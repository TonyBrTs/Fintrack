import React, { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { useApp } from "@/contexts/AppContext";
import {
  formatCurrency,
  getCurrencySymbol,
  parseCalendarDate,
  type TimeFilterPreset,
} from "@/lib/format";
import { DAYS_SHORT, MONTHS_FULL, MONTHS_SHORT } from "@/lib/i18n";
import type { Expense, Income } from "@/types";

interface CashflowChartProps {
  expenses: Expense[];
  incomes: Income[];
  preset?: TimeFilterPreset;
}

interface ChartBucket {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  net: number;
  txCount: number;
}

function formatCompactAxis(value: number, symbol: string): string {
  if (value <= 0) return `${symbol}0`;
  if (value >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${symbol}${Math.round(value / 1_000)}k`;
  return `${symbol}${Math.round(value)}`;
}

function getDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function CashflowChart({ expenses, incomes, preset = "this_month" }: CashflowChartProps) {
  const { palette, currency, language, t } = useApp();
  const isEn = language === "en";
  const SHORT_MONTHS = MONTHS_SHORT[language];
  const FULL_MONTHS = MONTHS_FULL[language];
  const SHORT_DAYS = DAYS_SHORT[language];

  const { title, buckets } = useMemo<{ title: string; buckets: ChartBucket[] }>(() => {
    const now = new Date();

    const makeWeeklyBucketsForMonth = (year: number, month: number, chartTitle: string) => {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const ranges: Array<[number, number]> = [
        [1, 7],
        [8, 14],
        [15, 21],
        [22, Math.min(28, daysInMonth)],
      ];
      if (daysInMonth > 28) {
        ranges.push([29, daysInMonth]);
      }

      const list: ChartBucket[] = ranges.map(([start, end], i) => ({
        key: `${year}-${month}-w${i}`,
        label: start === end ? `${start}` : `${start}-${end}`,
        fullLabel: isEn
          ? start === end
            ? `${FULL_MONTHS[month]} ${start}`
            : `${FULL_MONTHS[month]} ${start}–${end}`
          : start === end
            ? `${start} de ${FULL_MONTHS[month]}`
            : `Del ${start} al ${end} de ${FULL_MONTHS[month]}`,
        income: 0,
        expense: 0,
        net: 0,
        txCount: 0,
      }));

      const addToWeek = (date: Date, amount: number, kind: "income" | "expense") => {
        if (date.getFullYear() !== year || date.getMonth() !== month) return;
        const day = date.getDate();
        const idx = Math.min(list.length - 1, Math.floor((day - 1) / 7));
        const b = list[idx];
        if (!b) return;
        if (kind === "income") b.income += amount;
        else b.expense += amount;
        b.txCount += 1;
      };

      for (const e of expenses) addToWeek(parseCalendarDate(e.date), Number(e.amount || 0), "expense");
      for (const i of incomes) addToWeek(parseCalendarDate(i.date), Number(i.amount || 0), "income");
      for (const b of list) b.net = b.income - b.expense;

      return { title: chartTitle, buckets: list };
    };

    if (preset === "last_7_days") {
      const list: ChartBucket[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        list.push({
          key: getDateKey(d),
          label: SHORT_DAYS[d.getDay()],
          fullLabel: `${SHORT_DAYS[d.getDay()]} ${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
          income: 0,
          expense: 0,
          net: 0,
          txCount: 0,
        });
      }
      const map = new Map(list.map((b) => [b.key, b]));
      for (const e of expenses) {
        const b = map.get(getDateKey(parseCalendarDate(e.date)));
        if (b) {
          b.expense += Number(e.amount || 0);
          b.txCount += 1;
        }
      }
      for (const i of incomes) {
        const b = map.get(getDateKey(parseCalendarDate(i.date)));
        if (b) {
          b.income += Number(i.amount || 0);
          b.txCount += 1;
        }
      }
      for (const b of list) b.net = b.income - b.expense;
      return {
        title: isEn ? "Daily cashflow (7 days)" : "Flujo diario (7 días)",
        buckets: list,
      };
    }

    if (preset === "this_month") {
      return makeWeeklyBucketsForMonth(
        now.getFullYear(),
        now.getMonth(),
        isEn
          ? `Weekly cashflow (${FULL_MONTHS[now.getMonth()]})`
          : `Flujo semanal (${FULL_MONTHS[now.getMonth()]})`
      );
    }

    if (preset === "last_month") {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return makeWeeklyBucketsForMonth(
        prev.getFullYear(),
        prev.getMonth(),
        isEn
          ? `Weekly cashflow (${FULL_MONTHS[prev.getMonth()]})`
          : `Flujo semanal (${FULL_MONTHS[prev.getMonth()]})`
      );
    }

    if (preset === "this_year") {
      const year = now.getFullYear();
      const bimesters: Array<[number, number]> = [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [8, 9],
        [10, 11],
      ];
      const list: ChartBucket[] = bimesters.map(([m1, m2], idx) => ({
        key: `${year}-b${idx}`,
        label: `${SHORT_MONTHS[m1]}-${SHORT_MONTHS[m2]}`,
        fullLabel: `${FULL_MONTHS[m1]} – ${FULL_MONTHS[m2]} ${year}`,
        income: 0,
        expense: 0,
        net: 0,
        txCount: 0,
      }));
      for (const e of expenses) {
        const d = parseCalendarDate(e.date);
        if (d.getFullYear() === year) {
          const b = list[Math.floor(d.getMonth() / 2)];
          if (b) {
            b.expense += Number(e.amount || 0);
            b.txCount += 1;
          }
        }
      }
      for (const i of incomes) {
        const d = parseCalendarDate(i.date);
        if (d.getFullYear() === year) {
          const b = list[Math.floor(d.getMonth() / 2)];
          if (b) {
            b.income += Number(i.amount || 0);
            b.txCount += 1;
          }
        }
      }
      for (const b of list) b.net = b.income - b.expense;
      return { title: isEn ? `Annual cashflow (${year})` : `Flujo anual (${year})`, buckets: list };
    }

    // "all": last 6 calendar months
    const list: ChartBucket[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      list.push({
        key,
        label: SHORT_MONTHS[d.getMonth()],
        fullLabel: `${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
        income: 0,
        expense: 0,
        net: 0,
        txCount: 0,
      });
    }
    const map = new Map(list.map((b) => [b.key, b]));
    for (const e of expenses) {
      const d = parseCalendarDate(e.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = map.get(key);
      if (b) {
        b.expense += Number(e.amount || 0);
        b.txCount += 1;
      }
    }
    for (const i of incomes) {
      const d = parseCalendarDate(i.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = map.get(key);
      if (b) {
        b.income += Number(i.amount || 0);
        b.txCount += 1;
      }
    }
    for (const b of list) b.net = b.income - b.expense;
    return {
      title: isEn ? "Monthly cashflow (6 months)" : "Flujo mensual (6 meses)",
      buckets: list,
    };
  }, [expenses, incomes, preset, isEn, SHORT_MONTHS, FULL_MONTHS, SHORT_DAYS]);

  const [selectedIdx, setSelectedIdx] = useState<number>(buckets.length - 1);

  // Auto-focus latest bucket with activity whenever the selected period changes
  useEffect(() => {
    let latestWithData = buckets.length - 1;
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (buckets[i].txCount > 0) {
        latestWithData = i;
        break;
      }
    }
    setSelectedIdx(latestWithData);
  }, [preset, buckets.length]);

  const safeIdx = Math.min(Math.max(selectedIdx, 0), buckets.length - 1);
  const selected = buckets[safeIdx];
  const symbol = getCurrencySymbol(currency);

  const maxBarVal = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense)));

  const chartHeight = 148;
  const chartWidth = 324;
  const leftPad = 42;
  const rightPad = 6;
  const topPad = 14;
  const bottomPad = 24;
  const plotWidth = chartWidth - leftPad - rightPad;
  const usableHeight = chartHeight - topPad - bottomPad;
  const groupWidth = plotWidth / buckets.length;
  const barWidth = buckets.length >= 7 ? 10 : 12;

  const handleSelectBucket = (idx: number) => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedIdx(idx);
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: palette.text }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: palette.income }]} />
            <Text style={[styles.legendText, { color: palette.textMuted }]}>
              {t("summary.incomes")}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: palette.expense }]} />
            <Text style={[styles.legendText, { color: palette.textMuted }]}>
              {t("summary.expenses")}
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View
          style={[
            styles.summaryStrip,
            { backgroundColor: palette.inputBg, borderColor: palette.border },
          ]}
        >
          <View style={styles.summaryTopRow}>
            <Text style={[styles.monthTitle, { color: palette.text }]} numberOfLines={1}>
              {selected.fullLabel}
            </Text>
            <Text style={[styles.txCountText, { color: palette.textMuted }]}>
              {selected.txCount} {selected.txCount === 1 ? t("common.movement") : t("common.movements")}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                {t("summary.incomes")}
              </Text>
              <Text
                style={[styles.statValue, { color: palette.income }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                +{formatCurrency(selected.income, currency)}
              </Text>
            </View>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                {t("summary.expenses")}
              </Text>
              <Text
                style={[styles.statValue, { color: palette.expense }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                -{formatCurrency(selected.expense, currency)}
              </Text>
            </View>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>Balance</Text>
              <Text
                style={[
                  styles.statValue,
                  { color: selected.net >= 0 ? palette.income : palette.expense },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {selected.net >= 0 ? "+" : ""}
                {formatCurrency(selected.net, currency)}
              </Text>
            </View>
          </View>
        </View>

        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {[0, 0.5, 1].map((step) => {
            const y = topPad + usableHeight * (1 - step);
            const axisVal = maxBarVal * step;
            return (
              <React.Fragment key={step}>
                <Line
                  x1={leftPad}
                  y1={y}
                  x2={chartWidth - rightPad}
                  y2={y}
                  stroke={palette.hairline}
                  strokeWidth={1}
                  strokeDasharray={step === 0 ? undefined : "3 3"}
                />
                <SvgText
                  x={leftPad - 6}
                  y={y + 3}
                  fontSize={9}
                  fontFamily="Manrope_600SemiBold"
                  fill={palette.textMuted}
                  textAnchor="end"
                >
                  {formatCompactAxis(axisVal, symbol)}
                </SvgText>
              </React.Fragment>
            );
          })}

          {buckets.map((b, idx) => {
            const centerX = leftPad + idx * groupWidth + groupWidth / 2;
            const incH = b.income > 0 ? Math.max(4, (b.income / maxBarVal) * usableHeight) : 2;
            const expH = b.expense > 0 ? Math.max(4, (b.expense / maxBarVal) * usableHeight) : 2;
            const baseY = topPad + usableHeight;
            const isSelected = idx === safeIdx;

            return (
              <React.Fragment key={b.key}>
                {isSelected ? (
                  <Rect
                    x={centerX - groupWidth * 0.44}
                    y={topPad - 4}
                    width={groupWidth * 0.88}
                    height={usableHeight + 8}
                    rx={8}
                    fill={palette.accentBar}
                    fillOpacity={0.12}
                  />
                ) : null}
                <Rect
                  x={centerX - barWidth - 1.5}
                  y={baseY - incH}
                  width={barWidth}
                  height={incH}
                  rx={4}
                  fill={b.income > 0 ? palette.income : palette.accentTrack}
                  fillOpacity={isSelected ? 1 : 0.72}
                />
                <Rect
                  x={centerX + 1.5}
                  y={baseY - expH}
                  width={barWidth}
                  height={expH}
                  rx={4}
                  fill={b.expense > 0 ? palette.expense : palette.accentTrack}
                  fillOpacity={isSelected ? 1 : 0.72}
                />
                <SvgText
                  x={centerX}
                  y={chartHeight - 5}
                  fontSize={preset === "this_year" ? 8.5 : 10}
                  fontFamily={isSelected ? "Manrope_800ExtraBold" : "Manrope_600SemiBold"}
                  fill={isSelected ? palette.text : palette.textMuted}
                  textAnchor="middle"
                >
                  {b.label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>

        <View style={styles.monthPillsRow}>
          {buckets.map((b, idx) => {
            const active = idx === safeIdx;
            return (
              <Pressable
                key={b.key}
                onPress={() => handleSelectBucket(idx)}
                style={[
                  styles.monthPill,
                  {
                    backgroundColor: active ? palette.primarySoft : "transparent",
                    borderColor: active ? palette.accentBar : palette.border,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.monthPillText,
                    { color: active ? palette.accentBar : palette.textMuted },
                  ]}
                >
                  {b.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: { flex: 1, fontSize: 16, fontFamily: "Manrope_600SemiBold", letterSpacing: -0.2 },
  legend: { flexDirection: "row", gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: "Manrope_600SemiBold" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  summaryStrip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  summaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  monthTitle: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Manrope_800ExtraBold",
  },
  txCountText: {
    fontSize: 11,
    fontFamily: "Manrope_600SemiBold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statCol: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Manrope_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  statValue: {
    fontSize: 12.5,
    fontFamily: "Manrope_800ExtraBold",
  },
  monthPillsRow: {
    flexDirection: "row",
    gap: 5,
  },
  monthPill: {
    flex: 1,
    minHeight: 30,
    paddingHorizontal: 3,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthPillText: {
    fontSize: 10.5,
    fontFamily: "Manrope_700Bold",
  },
});
