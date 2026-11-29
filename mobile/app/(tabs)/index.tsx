import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Plus } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { categoryService, expenseService, incomeService } from "@/services";
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatDateGroupHeader,
  getDateRangeForPreset,
  isWithinDateRange,
  parseCalendarDate,
  TimeFilterPreset,
} from "@/lib/format";
import { getCategoryHex } from "@/constants/theme";
import { TimeFilterBar } from "@/components/fintrack/TimeFilterBar";
import { CashflowChart } from "@/components/fintrack/CashflowChart";
import { CategoryBreakdown } from "@/components/fintrack/CategoryBreakdown";
import { FinancialInsightsCard } from "@/components/fintrack/FinancialInsightsCard";
import { TransactionDetailModal } from "@/components/fintrack/TransactionDetailModal";
import {
  TransactionFormModal,
  TransactionFormValues,
} from "@/components/fintrack/TransactionFormModal";
import type { Category, Expense, Income } from "@/types";

interface UnifiedTx {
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

const MONTH_NAMES_ES = [
  "ENERO",
  "FEBRERO",
  "MARZO",
  "ABRIL",
  "MAYO",
  "JUNIO",
  "JULIO",
  "AGOSTO",
  "SEPTIEMBRE",
  "OCTUBRE",
  "NOVIEMBRE",
  "DICIEMBRE",
];

function getHeroPeriodTag(preset: TimeFilterPreset): string {
  const now = new Date();
  switch (preset) {
    case "this_month":
      return MONTH_NAMES_ES[now.getMonth()];
    case "last_month":
      return MONTH_NAMES_ES[(now.getMonth() + 11) % 12];
    case "last_7_days":
      return "ÚLTIMOS 7 DÍAS";
    case "this_year":
      return String(now.getFullYear());
    case "all":
      return "HISTORIAL";
  }
}

export default function DashboardScreen() {
  const { palette, currency, dataVersion, notifyDataChanged } = useApp();
  const { user } = useAuth();
  const router = useRouter();

  const [preset, setPreset] = useState<TimeFilterPreset>("this_month");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailTx, setDetailTx] = useState<{ kind: "expense" | "income"; item: Expense | Income } | null>(null);
  const [editingTx, setEditingTx] = useState<{ kind: "expense" | "income"; item: Expense | Income } | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);

    try {
      const [expRes, incRes, catRes] = await Promise.all([
        expenseService.getExpenses(),
        incomeService.getIncomes(),
        categoryService.getCategories(),
      ]);

      if (!expRes.ok && !incRes.ok) {
        setErrorMsg(expRes.error || incRes.error || "Error al cargar los datos.");
      }

      setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
      setIncomes(Array.isArray(incRes.data) ? incRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData, dataVersion]);

  const dateRange = useMemo(() => getDateRangeForPreset(preset), [preset]);

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => isWithinDateRange(e.date, dateRange)),
    [expenses, dateRange]
  );

  const filteredIncomes = useMemo(
    () => incomes.filter((i) => isWithinDateRange(i.date, dateRange)),
    [incomes, dateRange]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const totalIncomes = useMemo(
    () => filteredIncomes.reduce((sum, i) => sum + Number(i.amount || 0), 0),
    [filteredIncomes]
  );

  const netBalance = totalIncomes - totalExpenses;
  const savingsRate =
    totalIncomes > 0 ? Math.round(((totalIncomes - totalExpenses) / totalIncomes) * 100) : 0;

  const recentTransactions = useMemo<UnifiedTx[]>(() => {
    const merged: UnifiedTx[] = [
      ...filteredExpenses.map((e) => ({
        id: `exp-${e.id}`,
        kind: "expense" as const,
        raw: e,
        description: e.description || e.category,
        category: e.category,
        payment_method: e.payment_method,
        amount: Number(e.amount || 0),
        currency: e.currency || currency,
        date: e.date,
      })),
      ...filteredIncomes.map((i) => ({
        id: `inc-${i.id}`,
        kind: "income" as const,
        raw: i,
        description: i.description || i.source,
        category: i.source,
        payment_method: i.payment_method,
        amount: Number(i.amount || 0),
        currency: i.currency || currency,
        date: i.date,
      })),
    ];

    return merged
      .sort((a, b) => parseCalendarDate(b.date).getTime() - parseCalendarDate(a.date).getTime())
      .slice(0, 7);
  }, [filteredExpenses, filteredIncomes, currency]);

  const handleSaveEdit = async (values: TransactionFormValues, editingId?: string) => {
    if (!editingTx || !editingId) return { error: "Movimiento no válido." };
    if (editingTx.kind === "expense") {
      const res = await expenseService.updateExpense(editingId, {
        amount: values.amount,
        currency: values.currency,
        description: values.description,
        category: values.categoryOrSource,
        date: values.date,
        payment_method: values.payment_method,
      });
      if (!res.ok) return { error: res.error || "No se pudo actualizar el gasto." };
    } else {
      const res = await incomeService.updateIncome(editingId, {
        amount: values.amount,
        currency: values.currency,
        description: values.description,
        source: values.categoryOrSource,
        date: values.date,
        payment_method: values.payment_method,
      });
      if (!res.ok) return { error: res.error || "No se pudo actualizar el ingreso." };
    }
    notifyDataChanged();
    return {};
  };

  const handleDeleteTx = async (kind: "expense" | "income", id: string) => {
    const res =
      kind === "expense"
        ? await expenseService.deleteExpense(id)
        : await incomeService.deleteIncome(id);
    if (!res.ok) return { error: res.error || "No se pudo eliminar el movimiento." };
    notifyDataChanged();
    return {};
  };

  const userInitial = (
    (user?.user_metadata?.full_name as string | undefined)?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    "F"
  ).toUpperCase();

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <View style={[styles.topBar, { borderBottomColor: palette.hairline }]}>
          <Text style={[styles.pageTitle, { color: palette.text }]}>Resumen</Text>
          <Pressable
            onPress={() => router.push("/(tabs)/account")}
            style={[
              styles.avatarBtn,
              { backgroundColor: palette.cardElevated, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.avatarText, { color: palette.text }]}>{userInitial}</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={palette.text}
            />
          }
        >
          {errorMsg ? (
            <View style={[styles.errorCard, { backgroundColor: palette.expenseSoft }]}>
              <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
            </View>
          ) : null}

          {loading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color={palette.text} />
            </View>
          ) : (
            <>
              <View style={styles.heroBlock}>
                <Text style={[styles.heroLabel, { color: palette.textMuted }]}>
                  BALANCE NETO · {getHeroPeriodTag(preset)}
                </Text>
                <Text
                  style={[
                    styles.heroAmount,
                    { color: netBalance >= 0 ? palette.text : palette.expense },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatCurrency(netBalance, currency)}
                </Text>
                <View
                  style={[
                    styles.ratePill,
                    {
                      backgroundColor:
                        savingsRate >= 0 ? palette.incomeSoft : palette.expenseSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.ratePillText,
                      { color: savingsRate >= 0 ? palette.income : palette.expense },
                    ]}
                  >
                    {savingsRate >= 0 ? `+${savingsRate}% ahorro` : `${savingsRate}% balance`}
                  </Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => router.push("/(tabs)/expenses")}
                  style={({ pressed }) => [
                    styles.secondaryPill,
                    {
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Plus size={16} color={palette.text} strokeWidth={2} />
                  <Text style={[styles.secondaryPillText, { color: palette.text }]}>Gasto</Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push("/(tabs)/incomes")}
                  style={({ pressed }) => [
                    styles.primaryPill,
                    {
                      backgroundColor: palette.primary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Plus size={16} color={palette.primaryText} strokeWidth={2.2} />
                  <Text style={[styles.primaryPillText, { color: palette.primaryText }]}>
                    Ingreso
                  </Text>
                </Pressable>
              </View>

              <View style={styles.kpiRow}>
                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.metricTop}>
                    <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Ingresos</Text>
                    <Text style={[styles.metricCount, { color: palette.textMuted }]}>
                      {filteredIncomes.length}
                    </Text>
                  </View>
                  <Text
                    style={[styles.metricValue, { color: palette.income }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatCurrency(totalIncomes, currency)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.metricTop}>
                    <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Gastos</Text>
                    <Text style={[styles.metricCount, { color: palette.textMuted }]}>
                      {filteredExpenses.length}
                    </Text>
                  </View>
                  <Text
                    style={[styles.metricValue, { color: palette.expense }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatCurrency(totalExpenses, currency)}
                  </Text>
                </View>
              </View>

              <TimeFilterBar value={preset} onChange={setPreset} />

              <CashflowChart expenses={expenses} incomes={incomes} />

              <CategoryBreakdown
                expenses={filteredExpenses}
                categories={categories}
                currency={currency}
              />

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: palette.text }]}>Recientes</Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  {recentTransactions.length === 0 ? (
                    <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                      No hay movimientos en el período seleccionado.
                    </Text>
                  ) : (
                    recentTransactions.map((tx, index) => {
                      const isExpense = tx.kind === "expense";
                      const dotColor = getCategoryHex(tx.category, categories);
                      const dayLabel = formatDateGroupHeader(tx.date);
                      const dateShort =
                        dayLabel === "Hoy" || dayLabel === "Ayer"
                          ? dayLabel
                          : formatDateDDMMYYYY(tx.date);

                      return (
                        <Pressable
                          key={tx.id}
                          onPress={() => setDetailTx({ kind: tx.kind, item: tx.raw })}
                          style={({ pressed }) => [
                            styles.txRow,
                            index < recentTransactions.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: palette.hairline,
                            },
                            pressed && { opacity: 0.75 },
                          ]}
                        >
                          <View style={[styles.txDot, { backgroundColor: dotColor }]} />
                          <View style={styles.txInfo}>
                            <Text
                              style={[styles.txDesc, { color: palette.text }]}
                              numberOfLines={1}
                            >
                              {tx.description}
                            </Text>
                            <Text
                              style={[styles.txMeta, { color: palette.textMuted }]}
                              numberOfLines={1}
                            >
                              {tx.category} · {tx.payment_method} · {dateShort}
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

              <FinancialInsightsCard
                expenses={filteredExpenses}
                incomes={filteredIncomes}
              />
            </>
          )}
        </ScrollView>

        <TransactionDetailModal
          visible={Boolean(detailTx)}
          kind={detailTx?.kind ?? "expense"}
          item={detailTx?.item ?? null}
          categories={categories}
          onClose={() => setDetailTx(null)}
          onEdit={(item) => {
            if (detailTx) setEditingTx({ kind: detailTx.kind, item });
          }}
          onDelete={(id) => handleDeleteTx(detailTx?.kind ?? "expense", id)}
        />

        <TransactionFormModal
          visible={Boolean(editingTx)}
          kind={editingTx?.kind ?? "expense"}
          editingItem={editingTx?.item ?? null}
          categories={categories}
          onClose={() => setEditingTx(null)}
          onSave={handleSaveEdit}
          onDelete={(id) => handleDeleteTx(editingTx?.kind ?? "expense", id)}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "700",
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  errorCard: {
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  loaderBox: {
    paddingVertical: 64,
    alignItems: "center",
  },
  heroBlock: {
    alignItems: "center",
    paddingVertical: 4,
    gap: 6,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.2,
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: -1.1,
    fontVariant: ["tabular-nums"],
  },
  ratePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 2,
  },
  ratePillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryPillText: {
    fontSize: 14,
    fontWeight: "600",
  },
  primaryPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  primaryPillText: {
    fontSize: 14,
    fontWeight: "700",
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  metricCount: {
    fontSize: 11,
    fontWeight: "600",
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 2,
  },
  emptyText: {
    fontSize: 13,
    paddingVertical: 14,
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 10,
  },
  txDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txDesc: {
    fontSize: 14,
    fontWeight: "600",
  },
  txMeta: {
    fontSize: 12,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
});
