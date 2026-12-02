import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, type Href } from "expo-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Cloud,
  CloudOff,
  FileText,
  RefreshCw,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSync } from "@/contexts/SyncContext";
import { useResetScrollOnFocus } from "@/hooks/useResetScrollOnFocus";
import { categoryService, expenseService, incomeService } from "@/services";
import {
  formatCurrency,
  getDateRangeForPreset,
  isWithinDateRange,
  parseCalendarDate,
  TimeFilterPreset,
} from "@/lib/format";
import { BalanceHeroCard } from "@/components/fintrack/BalanceHeroCard";
import { BrandScreenHeader } from "@/components/fintrack/BrandScreenHeader";
import { CashflowChart } from "@/components/fintrack/CashflowChart";
import { CategoryBreakdown } from "@/components/fintrack/CategoryBreakdown";
import { FinancialInsightsCard } from "@/components/fintrack/FinancialInsightsCard";
import {
  RecentTransactionsCard,
  type RecentUnifiedTx,
} from "@/components/fintrack/RecentTransactionsCard";
import { TimeFilterBar } from "@/components/fintrack/TimeFilterBar";
import {
  OnboardingModal,
  getOnboardingStorageKey,
} from "@/components/fintrack/OnboardingModal";
import { UserAvatar } from "@/components/fintrack/UserAvatar";
import { TransactionDetailModal } from "@/components/fintrack/TransactionDetailModal";
import {
  TransactionFormModal,
  TransactionFormValues,
} from "@/components/fintrack/TransactionFormModal";
import type { Category, Expense, Income } from "@/types";

const MONTHS_ES = [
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
      return MONTHS_ES[now.getMonth()];
    case "last_month":
      return MONTHS_ES[(now.getMonth() + 11) % 12];
    case "last_7_days":
      return "ÚLTIMOS 7 DÍAS";
    case "this_year":
      return String(now.getFullYear());
    case "all":
      return "HISTORIAL";
  }
}

export default function DashboardScreen() {
  const { palette, isDark, currency, dataVersion, notifyDataChanged } = useApp();
  const { user } = useAuth();
  const { isOffline, isSyncing, pendingCount } = useSync();
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  useResetScrollOnFocus(scrollRef);

  const [preset, setPreset] = useState<TimeFilterPreset>("this_month");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailTx, setDetailTx] = useState<{
    kind: "expense" | "income";
    item: Expense | Income;
  } | null>(null);
  const [editingTx, setEditingTx] = useState<{
    kind: "expense" | "income";
    item: Expense | Income;
  } | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    AsyncStorage.getItem(getOnboardingStorageKey(user.id))
      .then((seen) => {
        if (active && seen !== "true") {
          setShowOnboarding(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleCloseOnboarding = useCallback(() => {
    setShowOnboarding(false);
    if (user?.id) {
      AsyncStorage.setItem(getOnboardingStorageKey(user.id), "true").catch(() => {});
    }
  }, [user?.id]);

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

  const recentTransactions = useMemo<RecentUnifiedTx[]>(() => {
    const merged: RecentUnifiedTx[] = [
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
    const res =
      editingTx.kind === "expense"
        ? await expenseService.updateExpense(editingId, {
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            category: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          })
        : await incomeService.updateIncome(editingId, {
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            source: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          });
    if (!res.ok) return { error: res.error || "No se pudo actualizar el movimiento." };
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

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <BrandScreenHeader
          title="Resumen"
          subtitle={`FINTRACK · ${getHeroPeriodTag(preset)}`}
          showSyncBadge={false}
          rightSlot={
            <Pressable
              onPress={() => router.push("/(tabs)/account")}
              style={({ pressed }) => [styles.avatarWrap, { opacity: pressed ? 0.78 : 1 }]}
            >
              <UserAvatar user={user} size={38} />
              <View
                style={[
                  styles.cloudBadge,
                  {
                    backgroundColor: isSyncing
                      ? palette.accentBar
                      : isOffline || pendingCount > 0
                        ? palette.warning
                        : palette.income,
                    borderColor: isDark ? "#090D16" : "#E8EDF5",
                  },
                ]}
              >
                {isSyncing ? (
                  <RefreshCw size={9} color="#FFFFFF" strokeWidth={2.8} />
                ) : isOffline || pendingCount > 0 ? (
                  <CloudOff size={9} color="#090D16" strokeWidth={2.8} />
                ) : (
                  <Cloud size={9} color="#FFFFFF" strokeWidth={2.8} />
                )}
              </View>
            </Pressable>
          }
        />

        <ScrollView
          ref={scrollRef}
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
              <BalanceHeroCard
                netBalance={netBalance}
                savingsRate={savingsRate}
                currency={currency}
                onAddExpense={() => router.push("/(tabs)/expenses")}
                onAddIncome={() => router.push("/(tabs)/incomes")}
              />

              <View style={styles.kpiRow}>
                <View
                  style={[
                    styles.metricCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.metricTop}>
                    <View style={styles.metricTitleWrap}>
                      <View style={[styles.metricIconDot, { backgroundColor: palette.incomeSoft }]}>
                        <ArrowDownLeft size={12} color={palette.income} strokeWidth={2.5} />
                      </View>
                      <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Ingresos</Text>
                    </View>
                    <View style={[styles.metricCountPill, { backgroundColor: palette.inputBg }]}>
                      <Text style={[styles.metricCount, { color: palette.textMuted }]}>
                        {filteredIncomes.length}
                      </Text>
                    </View>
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
                    <View style={styles.metricTitleWrap}>
                      <View
                        style={[styles.metricIconDot, { backgroundColor: palette.expenseSoft }]}
                      >
                        <ArrowUpRight size={12} color={palette.expense} strokeWidth={2.5} />
                      </View>
                      <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Gastos</Text>
                    </View>
                    <View style={[styles.metricCountPill, { backgroundColor: palette.inputBg }]}>
                      <Text style={[styles.metricCount, { color: palette.textMuted }]}>
                        {filteredExpenses.length}
                      </Text>
                    </View>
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

              <Pressable
                onPress={() => {
                  if (Platform.OS !== "web") {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }
                  router.push("/reports" as Href);
                }}
                style={({ pressed }) => [
                  styles.reportBanner,
                  {
                    backgroundColor: palette.card,
                    borderColor: isDark ? "rgba(96, 165, 250, 0.24)" : palette.border,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <View style={[styles.reportIconBox, { backgroundColor: palette.primarySoft }]}>
                  <FileText size={18} color={palette.accentBar} strokeWidth={2.2} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.reportTitle, { color: palette.text }]}>
                    Reportes y Estado de Cuenta
                  </Text>
                  <Text style={[styles.reportSub, { color: palette.textMuted }]}>
                    Abrir PDF oficial o exportar CSV
                  </Text>
                </View>
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>

              <TimeFilterBar value={preset} onChange={setPreset} />

              <CashflowChart expenses={expenses} incomes={incomes} />

              <CategoryBreakdown
                expenses={filteredExpenses}
                categories={categories}
                currency={currency}
              />

              <RecentTransactionsCard
                transactions={recentTransactions}
                categories={categories}
                onSelect={(tx) => setDetailTx({ kind: tx.kind, item: tx.raw })}
              />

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
          categories={categories.filter((c) => c.type === (editingTx?.kind ?? "expense"))}
          onClose={() => setEditingTx(null)}
          onSave={handleSaveEdit}
          onDelete={
            editingTx ? (id) => handleDeleteTx(editingTx.kind, id) : undefined
          }
        />

        <OnboardingModal visible={showOnboarding} onClose={handleCloseOnboarding} />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  avatarWrap: {
    position: "relative",
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 14,
    fontFamily: "Manrope_800ExtraBold",
  },
  cloudBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  errorCard: {
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
  },
  loaderBox: {
    paddingVertical: 64,
    alignItems: "center",
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 8,
  },
  metricTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metricIconDot: {
    width: 22,
    height: 22,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  metricCountPill: {
    minWidth: 22,
    height: 20,
    borderRadius: 999,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
  metricCount: {
    fontSize: 11,
    fontFamily: "Manrope_600SemiBold",
  },
  metricValue: {
    fontSize: 18,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  reportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  reportIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  reportTitle: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.1,
  },
  reportSub: {
    fontSize: 11.5,
    fontFamily: "Manrope_500Medium",
    marginTop: 1,
  },
});
