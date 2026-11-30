import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
  Plus,
  RefreshCw,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSync } from "@/contexts/SyncContext";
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
  const { palette, isDark, currency, dataVersion, notifyDataChanged } = useApp();
  const { user } = useAuth();
  const { isOffline, isSyncing, pendingCount } = useSync();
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
          <View style={styles.brandHeader}>
            <View
              style={[
                styles.brandMarkBox,
                {
                  backgroundColor: isDark ? "#0D1526" : "#090D16",
                  borderColor: isDark ? "rgba(96, 165, 250, 0.25)" : "rgba(15, 23, 42, 0.12)",
                },
              ]}
            >
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.brandMarkImg}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={[styles.pageTitle, { color: palette.text }]}>Resumen</Text>
              <Text style={[styles.pageSubtitle, { color: palette.textMuted }]}>
                FinTrack · {getHeroPeriodTag(preset)}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/(tabs)/account")}
            style={({ pressed }) => [
              styles.avatarWrap,
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <View
              style={[
                styles.avatarBtn,
                {
                  backgroundColor: isDark ? "rgba(59, 130, 246, 0.14)" : "rgba(37, 99, 235, 0.10)",
                  borderColor: isDark ? "rgba(96, 165, 250, 0.35)" : "rgba(37, 99, 235, 0.28)",
                },
              ]}
            >
              <Text style={[styles.avatarText, { color: palette.accentBar }]}>{userInitial}</Text>
            </View>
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
              <LinearGradient
                colors={
                  isDark
                    ? ["#152238", "#0F182B", "#0B1120"]
                    : ["#FFFFFF", "#F8FAFC", "#EEF4FF"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.heroCard,
                  {
                    borderColor: isDark ? "rgba(96, 165, 250, 0.22)" : palette.border,
                  },
                ]}
              >
                <View style={styles.heroTopRow}>
                  <Text style={[styles.heroLabel, { color: palette.textMuted }]}>
                    BALANCE NETO
                  </Text>
                  <View
                    style={[
                      styles.ratePill,
                      {
                        backgroundColor:
                          savingsRate >= 0 ? palette.incomeSoft : palette.expenseSoft,
                        borderColor:
                          savingsRate >= 0
                            ? "rgba(16, 185, 129, 0.28)"
                            : "rgba(244, 63, 94, 0.28)",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rateDot,
                        { backgroundColor: savingsRate >= 0 ? palette.income : palette.expense },
                      ]}
                    />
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
                    styles.heroDivider,
                    {
                      backgroundColor: isDark
                        ? "rgba(255, 255, 255, 0.07)"
                        : "rgba(15, 23, 42, 0.07)",
                    },
                  ]}
                />

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => {
                      if (Platform.OS !== "web") {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      }
                      router.push("/(tabs)/expenses");
                    }}
                    style={({ pressed }) => [
                      styles.quickBtnWrap,
                      { transform: [{ scale: pressed ? 0.97 : 1 }] },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isDark
                          ? ["rgba(244, 63, 94, 0.20)", "rgba(244, 63, 94, 0.08)"]
                          : ["#FFF1F2", "#FFE4E6"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.quickBtn,
                        {
                          borderColor: isDark
                            ? "rgba(244, 63, 94, 0.34)"
                            : "rgba(244, 63, 94, 0.28)",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.quickIconCircle,
                          {
                            backgroundColor: isDark
                              ? "rgba(244, 63, 94, 0.24)"
                              : "rgba(244, 63, 94, 0.16)",
                          },
                        ]}
                      >
                        <Plus size={16} color={palette.expense} strokeWidth={2.7} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={[styles.quickTitle, { color: palette.text }]}>Gasto</Text>
                        <Text style={[styles.quickSub, { color: palette.textMuted }]}>
                          Registrar
                        </Text>
                      </View>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      if (Platform.OS !== "web") {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      }
                      router.push("/(tabs)/incomes");
                    }}
                    style={({ pressed }) => [
                      styles.quickBtnWrap,
                      { transform: [{ scale: pressed ? 0.97 : 1 }] },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isDark
                          ? ["rgba(16, 185, 129, 0.22)", "rgba(16, 185, 129, 0.08)"]
                          : ["#ECFDF5", "#D1FAE5"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.quickBtn,
                        {
                          borderColor: isDark
                            ? "rgba(16, 185, 129, 0.36)"
                            : "rgba(16, 185, 129, 0.30)",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.quickIconCircle,
                          {
                            backgroundColor: isDark
                              ? "rgba(16, 185, 129, 0.24)"
                              : "rgba(16, 185, 129, 0.16)",
                          },
                        ]}
                      >
                        <Plus size={16} color={palette.income} strokeWidth={2.7} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={[styles.quickTitle, { color: palette.text }]}>Ingreso</Text>
                        <Text style={[styles.quickSub, { color: palette.textMuted }]}>
                          Registrar
                        </Text>
                      </View>
                    </LinearGradient>
                  </Pressable>
                </View>
              </LinearGradient>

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
                      <View style={[styles.metricIconDot, { backgroundColor: palette.expenseSoft }]}>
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
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  brandMarkBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkImg: {
    width: "100%",
    height: "100%",
  },
  pageTitle: {
    fontSize: 22,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 11,
    fontFamily: "Manrope_600SemiBold",
    letterSpacing: 0.6,
    marginTop: 1,
  },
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
  avatarText: {
    fontSize: 14,
    fontFamily: "Manrope_800ExtraBold",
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
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroLabel: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 1.2,
  },
  heroAmount: {
    fontSize: 38,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -1.4,
    fontVariant: ["tabular-nums"],
  },
  ratePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ratePillText: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
  },
  heroDivider: {
    height: 1,
    width: "100%",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickBtnWrap: {
    flex: 1,
  },
  quickBtn: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  quickIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.2,
  },
  quickSub: {
    fontSize: 11,
    fontFamily: "Manrope_500Medium",
    marginTop: 1,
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
    fontSize: 20,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Manrope_600SemiBold",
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
    fontFamily: "Manrope_400Regular",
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
    fontFamily: "Manrope_600SemiBold",
  },
  txMeta: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  txAmount: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
});
