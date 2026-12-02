import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShieldCheck, Target, TrendingDown, TrendingUp } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { translateCategoryLabel } from "@/lib/i18n";
import type { Expense, Income } from "@/types";

interface FinancialInsightsCardProps {
  expenses: Expense[];
  incomes: Income[];
}

interface InsightRow {
  id: string;
  tone: "income" | "expense" | "warning" | "neutral";
  title: string;
  desc: string;
}

export function FinancialInsightsCard({ expenses, incomes }: FinancialInsightsCardProps) {
  const { palette, language, t } = useApp();
  const isEn = language === "en";

  const insights = useMemo<InsightRow[]>(() => {
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalIncomes = incomes.reduce((s, i) => s + Number(i.amount || 0), 0);

    if (expenses.length === 0 && incomes.length === 0) {
      return [
        {
          id: "rule-50-30-20",
          tone: "neutral",
          title: isEn ? "50 / 30 / 20 Rule" : "Regla 50 / 30 / 20",
          desc: isEn
            ? "Allocate 50% to needs, 30% to lifestyle, and at least 20% to monthly savings."
            : "Destina 50% a necesidades, 30% a estilo de vida y al menos 20% a ahorro mensual.",
        },
        {
          id: "emergency",
          tone: "warning",
          title: isEn ? "Emergency fund" : "Fondo de emergencia",
          desc: isEn
            ? "Build a 3 to 6 month cushion of essential expenses for unexpected events."
            : "Construye un respaldo de 3 a 6 meses de gastos fijos para imprevistos.",
        },
      ];
    }

    const list: InsightRow[] = [];
    const savingsRate =
      totalIncomes > 0 ? ((totalIncomes - totalExpenses) / totalIncomes) * 100 : -100;

    if (savingsRate >= 20) {
      list.push({
        id: "savings-high",
        tone: "income",
        title: isEn
          ? `Strong savings rate (${savingsRate.toFixed(1)}%)`
          : `Tasa de ahorro sólida (${savingsRate.toFixed(1)}%)`,
        desc: isEn
          ? "You beat the recommended 20% savings target in this period."
          : "Superas el objetivo recomendado del 20% en este período.",
      });
    } else if (savingsRate > 0) {
      list.push({
        id: "savings-mid",
        tone: "warning",
        title: isEn
          ? `Savings margin: ${savingsRate.toFixed(1)}%`
          : `Margen de ahorro: ${savingsRate.toFixed(1)}%`,
        desc: isEn
          ? "You are positive; getting closer to 20% will strengthen your goals and liquidity."
          : "Estás en positivo; acercarte al 20% fortalecerá tus metas y liquidez.",
      });
    } else {
      list.push({
        id: "savings-neg",
        tone: "expense",
        title: isEn ? "Expenses exceed income" : "Gastos por encima de ingresos",
        desc: isEn
          ? "Review non-essential categories in this period to restore a positive balance."
          : "Revisa los rubros prescindibles de este período para recuperar balance positivo.",
      });
    }

    const byCategory = new Map<string, number>();
    for (const e of expenses) {
      const cat = e.category || "Otros";
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + Number(e.amount || 0));
    }
    const top = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1])[0];
    if (top && totalExpenses > 0) {
      const share = Math.round((top[1] / totalExpenses) * 100);
      const topLabel = translateCategoryLabel(top[0], language);
      list.push({
        id: "top-cat",
        tone: share >= 45 ? "expense" : "neutral",
        title: isEn
          ? `Highest impact: ${topLabel} (${share}%)`
          : `Mayor impacto: ${topLabel} (${share}%)`,
        desc: isEn
          ? "Focusing on your top spending category unlocks the biggest real savings."
          : "Concentrar atención en tu categoría principal genera el mayor ahorro real.",
      });
    }

    return list;
  }, [expenses, incomes, isEn, language]);

  const getToneColors = (tone: InsightRow["tone"]) => {
    switch (tone) {
      case "income":
        return { fg: palette.income, bg: palette.incomeSoft };
      case "expense":
        return { fg: palette.expense, bg: palette.expenseSoft };
      case "warning":
        return { fg: palette.warning, bg: palette.warningSoft };
      default:
        return { fg: palette.accentBar, bg: palette.primarySoft };
    }
  };

  const renderIcon = (tone: InsightRow["tone"], color: string) => {
    switch (tone) {
      case "income":
        return <TrendingUp size={15} color={color} />;
      case "expense":
        return <TrendingDown size={15} color={color} />;
      case "warning":
        return <ShieldCheck size={15} color={color} />;
      default:
        return <Target size={15} color={color} />;
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>
        {t("summary.insightsTitle")}
      </Text>
      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
        {insights.map((item, idx) => {
          const { fg, bg } = getToneColors(item.tone);
          return (
            <View
              key={item.id}
              style={[
                styles.row,
                idx < insights.length - 1 && {
                  paddingBottom: 12,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: palette.hairline,
                },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: bg }]}>
                {renderIcon(item.tone, fg)}
              </View>
              <View style={styles.textCol}>
                <Text style={[styles.itemTitle, { color: palette.text }]}>{item.title}</Text>
                <Text style={[styles.itemDesc, { color: palette.textMuted }]}>{item.desc}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionTitle: { fontSize: 16, fontFamily: "Manrope_600SemiBold", letterSpacing: -0.2 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  textCol: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  itemDesc: { fontSize: 12, lineHeight: 17 },
});
