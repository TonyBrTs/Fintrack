import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { useApp } from "@/contexts/AppContext";
import { parseCalendarDate } from "@/lib/format";
import type { Expense, Income } from "@/types";

interface CashflowChartProps {
  expenses: Expense[];
  incomes: Income[];
}

const SHORT_MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function CashflowChart({ expenses, incomes }: CashflowChartProps) {
  const { palette } = useApp();

  const buckets = useMemo(() => {
    const now = new Date();
    const list: Array<{ key: string; label: string; income: number; expense: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      list.push({ key, label: SHORT_MONTHS[d.getMonth()], income: 0, expense: 0 });
    }

    const map = new Map(list.map((b) => [b.key, b]));
    for (const e of expenses) {
      const d = parseCalendarDate(e.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = map.get(key);
      if (bucket) bucket.expense += Number(e.amount || 0);
    }
    for (const i of incomes) {
      const d = parseCalendarDate(i.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = map.get(key);
      if (bucket) bucket.income += Number(i.amount || 0);
    }

    return list;
  }, [expenses, incomes]);

  const maxVal = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.income, b.expense))
  );

  const chartHeight = 120;
  const chartWidth = 312;
  const topPad = 10;
  const bottomPad = 24;
  const usableHeight = chartHeight - topPad - bottomPad;
  const groupWidth = chartWidth / buckets.length;
  const barWidth = 12;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Flujo (últimos 6 meses)</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: palette.income }]} />
            <Text style={[styles.legendText, { color: palette.textMuted }]}>Ingresos</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: palette.expense }]} />
            <Text style={[styles.legendText, { color: palette.textMuted }]}>Gastos</Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {[0.25, 0.5, 0.75, 1].map((step) => {
            const y = topPad + usableHeight * (1 - step);
            return (
              <Line
                key={step}
                x1={0}
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke={palette.hairline}
                strokeWidth={1}
              />
            );
          })}

          {buckets.map((b, idx) => {
            const centerX = idx * groupWidth + groupWidth / 2;
            const incH = b.income > 0 ? Math.max(4, (b.income / maxVal) * usableHeight) : 2;
            const expH = b.expense > 0 ? Math.max(4, (b.expense / maxVal) * usableHeight) : 2;
            const baseY = topPad + usableHeight;

            return (
              <React.Fragment key={b.key}>
                <Rect
                  x={centerX - barWidth - 2}
                  y={baseY - incH}
                  width={barWidth}
                  height={incH}
                  rx={4}
                  fill={b.income > 0 ? palette.income : palette.accentTrack}
                />
                <Rect
                  x={centerX + 2}
                  y={baseY - expH}
                  width={barWidth}
                  height={expH}
                  rx={4}
                  fill={b.expense > 0 ? palette.expense : palette.accentTrack}
                />
                <SvgText
                  x={centerX}
                  y={chartHeight - 6}
                  fontSize={10}
                  fontFamily="Manrope_600SemiBold"
                  fill={palette.textMuted}
                  textAnchor="middle"
                >
                  {b.label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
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
  },
  sectionTitle: { fontSize: 16, fontFamily: "Manrope_600SemiBold", letterSpacing: -0.2 },
  legend: { flexDirection: "row", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: "Manrope_600SemiBold"},
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
  },
});
