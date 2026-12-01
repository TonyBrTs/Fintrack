import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { useApp } from "@/contexts/AppContext";
import { parseCalendarDate } from "@/lib/format";
import type { Expense, Income } from "@/types";

interface CashflowChartProps {
  expenses: Expense[];
  incomes: Income[];
}

const SHORT_MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = (prev.x + curr.x) / 2;
    d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

export function CashflowChart({ expenses, incomes }: CashflowChartProps) {
  const { palette } = useApp();

  const buckets = useMemo(() => {
    const now = new Date();
    const list: Array<{ key: string; label: string; income: number; expense: number; net: number }> =
      [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      list.push({ key, label: SHORT_MONTHS[d.getMonth()], income: 0, expense: 0, net: 0 });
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
    for (const b of list) {
      b.net = b.income - b.expense;
    }

    return list;
  }, [expenses, incomes]);

  const maxBarVal = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense)));

  const chartHeight = 124;
  const chartWidth = 312;
  const topPad = 12;
  const bottomPad = 24;
  const usableHeight = chartHeight - topPad - bottomPad;
  const groupWidth = chartWidth / buckets.length;
  const barWidth = 12;

  // Line chart scale (supports positive and negative net balance cleanly)
  const lineValues = buckets.flatMap((b) => [b.income, b.expense, b.net]);
  const lineMin = Math.min(0, ...lineValues);
  const lineMax = Math.max(1, ...lineValues);
  const lineSpan = Math.max(1, lineMax - lineMin);

  const mapLineY = (val: number) =>
    topPad + usableHeight - ((val - lineMin) / lineSpan) * usableHeight;

  const incomePoints = buckets.map((b, idx) => ({
    x: idx * groupWidth + groupWidth / 2,
    y: mapLineY(b.income),
  }));
  const expensePoints = buckets.map((b, idx) => ({
    x: idx * groupWidth + groupWidth / 2,
    y: mapLineY(b.expense),
  }));
  const netPoints = buckets.map((b, idx) => ({
    x: idx * groupWidth + groupWidth / 2,
    y: mapLineY(b.net),
  }));

  const incomePath = buildSmoothPath(incomePoints);
  const expensePath = buildSmoothPath(expensePoints);
  const netPath = buildSmoothPath(netPoints);
  const baseLineY = mapLineY(0);

  const incomeAreaPath =
    incomePoints.length > 1
      ? `${incomePath} L ${incomePoints[incomePoints.length - 1].x} ${baseLineY} L ${incomePoints[0].x} ${baseLineY} Z`
      : "";

  return (
    <View style={styles.wrapper}>
      {/* Bar Chart: Income vs Expenses */}
      <View style={styles.section}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Flujo mensual (barras)
          </Text>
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
              const incH = b.income > 0 ? Math.max(4, (b.income / maxBarVal) * usableHeight) : 2;
              const expH = b.expense > 0 ? Math.max(4, (b.expense / maxBarVal) * usableHeight) : 2;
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

      {/* Line Chart: Income, Expenses & Net Balance Trend */}
      <View style={styles.section}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            Tendencia (lineal)
          </Text>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: palette.income }]} />
              <Text style={[styles.legendText, { color: palette.textMuted }]}>Ing.</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: palette.expense }]} />
              <Text style={[styles.legendText, { color: palette.textMuted }]}>Gasto</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: palette.accentBar }]} />
              <Text style={[styles.legendText, { color: palette.textMuted }]}>Balance</Text>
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
            <Defs>
              <SvgGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={palette.income} stopOpacity="0.22" />
                <Stop offset="1" stopColor={palette.income} stopOpacity="0.01" />
              </SvgGradient>
            </Defs>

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

            {incomeAreaPath ? <Path d={incomeAreaPath} fill="url(#incomeAreaGrad)" /> : null}

            <Path
              d={incomePath}
              fill="none"
              stroke={palette.income}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <Path
              d={expensePath}
              fill="none"
              stroke={palette.expense}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <Path
              d={netPath}
              fill="none"
              stroke={palette.accentBar}
              strokeWidth={2}
              strokeDasharray="4 3"
              strokeLinecap="round"
            />

            {buckets.map((b, idx) => {
              const incPt = incomePoints[idx];
              const expPt = expensePoints[idx];
              const netPt = netPoints[idx];
              return (
                <React.Fragment key={b.key}>
                  <Circle cx={incPt.x} cy={incPt.y} r={3} fill={palette.income} />
                  <Circle cx={expPt.x} cy={expPt.y} r={3} fill={palette.expense} />
                  <Circle cx={netPt.x} cy={netPt.y} r={2.8} fill={palette.accentBar} />
                  <SvgText
                    x={incPt.x}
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 16 },
  section: { gap: 8 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 16, fontFamily: "Manrope_600SemiBold", letterSpacing: -0.2 },
  legend: { flexDirection: "row", gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendText: { fontSize: 11, fontFamily: "Manrope_600SemiBold" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
  },
});
