import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useApp } from "@/contexts/AppContext";
import { monoFontFamily } from "@/constants/theme";
import { CategoryAvatar } from "@/components/fintrack/CategoryAvatar";
import { translateCategoryLabel } from "@/lib/i18n";
import type { Category, Expense } from "@/types";

interface CategoryBreakdownProps {
  expenses: Expense[];
  categories: Category[];
  currency: string;
}

export function CategoryBreakdown({ expenses, categories }: CategoryBreakdownProps) {
  const { palette, language, t } = useApp();

  const total = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const rows = React.useMemo(() => {
    if (total <= 0) return [];
    const grouped = new Map<string, number>();
    for (const exp of expenses) {
      const key = exp.category || "Otros";
      grouped.set(key, (grouped.get(key) ?? 0) + Number(exp.amount || 0));
    }
    return Array.from(grouped.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [expenses, total]);

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>
        {t("summary.breakdownTitle")}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        {rows.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            {t("summary.breakdownEmpty")}
          </Text>
        ) : (
          rows.map(([cat, amount], index) => {
            const pct = Math.min(100, Math.round((amount / total) * 100));
            return (
              <View
                key={cat}
                style={[
                  styles.row,
                  index < rows.length - 1 && {
                    paddingBottom: 14,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.hairline,
                  },
                ]}
              >
                <View style={styles.rowTop}>
                  <View style={styles.catLeft}>
                    <CategoryAvatar category={cat} categories={categories} size="sm" />
                    <Text style={[styles.catName, { color: palette.text }]} numberOfLines={1}>
                      {translateCategoryLabel(cat, language)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.pctText,
                      { color: palette.textMuted, fontFamily: monoFontFamily },
                    ]}
                  >
                    {pct}%
                  </Text>
                </View>
                <View style={[styles.track, { backgroundColor: palette.accentTrack }]}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${Math.max(4, pct)}%`, backgroundColor: palette.accentBar },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Manrope_600SemiBold",
    letterSpacing: -0.2,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  empty: {
    fontSize: 13,
    fontFamily: "Manrope_400Regular",
  },
  row: {
    gap: 8,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  catLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  catName: {
    fontSize: 14,
    fontFamily: "Manrope_500Medium",
    flex: 1,
  },
  pctText: {
    fontSize: 13,
    fontFamily: "Manrope_500Medium",
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
