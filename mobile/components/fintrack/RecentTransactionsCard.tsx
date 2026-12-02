import { Pressable, StyleSheet, Text, View } from "react-native";
import { useApp } from "@/contexts/AppContext";
import { CategoryAvatar } from "@/components/fintrack/CategoryAvatar";
import { formatCurrency, formatDateDDMMYYYY, formatDateGroupHeader } from "@/lib/format";
import { translateCategoryLabel, translatePaymentLabel } from "@/lib/i18n";
import type { Category, Expense, Income } from "@/types";

export interface RecentUnifiedTx {
  id: string;
  kind: "expense" | "income";
  raw: Expense | Income;
  description: string;
  category: string;
  payment_method: string;
  amount: number;
  currency: string;
  date: string | Date;
}

interface RecentTransactionsCardProps {
  transactions: RecentUnifiedTx[];
  categories: Category[];
  onSelect: (tx: RecentUnifiedTx) => void;
}

export function RecentTransactionsCard({
  transactions,
  categories,
  onSelect,
}: RecentTransactionsCardProps) {
  const { palette, language, t } = useApp();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: palette.text }]}>
        {t("summary.recentTitle")}
      </Text>
      <View
        style={[
          styles.listCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        {transactions.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>
            {t("summary.recentEmpty")}
          </Text>
        ) : (
          transactions.map((tx, index) => {
            const isExpense = tx.kind === "expense";
            const dayLabel = formatDateGroupHeader(tx.date);
            const dateShort =
              dayLabel === "Hoy"
                ? t("common.today")
                : dayLabel === "Ayer"
                  ? t("common.yesterday")
                  : formatDateDDMMYYYY(tx.date);

            return (
              <Pressable
                key={tx.id}
                onPress={() => onSelect(tx)}
                style={({ pressed }) => [
                  styles.txRow,
                  index < transactions.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.hairline,
                  },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <CategoryAvatar category={tx.category} categories={categories} size="sm" />
                <View style={styles.txInfo}>
                  <Text style={[styles.txDesc, { color: palette.text }]} numberOfLines={1}>
                    {tx.description}
                  </Text>
                  <Text style={[styles.txMeta, { color: palette.textMuted }]} numberOfLines={1}>
                    {translateCategoryLabel(tx.category, language)} ·{" "}
                    {translatePaymentLabel(tx.payment_method, language)} · {dateShort}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmount,
                    { color: isExpense ? palette.expense : palette.income },
                  ]}
                >
                  {isExpense ? "-" : "+"}
                  {formatCurrency(tx.amount, tx.currency)}
                </Text>
              </Pressable>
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
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.2,
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 24,
    fontSize: 13,
    fontFamily: "Manrope_400Regular",
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    gap: 12,
  },
  txDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txDesc: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  txMeta: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  txAmount: {
    fontSize: 14,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
});
