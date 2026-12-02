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
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  SlidersHorizontal,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { expenseService, goalService, incomeService } from "@/services";
import {
  formatCurrency,
  formatDateDDMMYYYY,
  getCustomDateRange,
  getDateRangeForPreset,
  getTodayLocal,
  isWithinDateRange,
  parseCalendarDate,
  TimeFilterPreset,
} from "@/lib/format";
import { exportReportCSV, exportReportPDF, ReportRow } from "@/lib/reportExport";
import { translateCategoryLabel } from "@/lib/i18n";
import { monoFontFamily } from "@/constants/theme";
import { AppButton } from "@/components/fintrack/AppButton";
import { DateRangeSelector } from "@/components/fintrack/DateRangeSelector";
import { SelectField } from "@/components/fintrack/SelectField";
import type { Expense, Goal, Income } from "@/types";

type ReportPeriodOption = TimeFilterPreset | "custom";

export default function ReportsScreen() {
  const { palette, currency, language, t } = useApp();
  const isEn = language === "en";
  const { user } = useAuth();
  const { toast } = useFeedback();
  const router = useRouter();

  const periodLabels: Record<ReportPeriodOption, string> = useMemo(
    () => ({
      this_month: t("period.this_month"),
      last_7_days: isEn ? "Last 7 days" : "Últimos 7 días",
      last_month: t("period.last_month"),
      this_year: t("period.this_year"),
      all: isEn ? "All time" : "Todo el historial",
      custom: isEn ? "Custom date range" : "Rango de fechas",
    }),
    [isEn, t]
  );

  const kindLabels: Record<"all" | "expense" | "income", string> = useMemo(
    () => ({
      all: isEn ? "All (Income & Expenses)" : "Todos (Ingresos y Gastos)",
      expense: t("reports.typeExpenses"),
      income: t("reports.typeIncomes"),
    }),
    [isEn, t]
  );

  const [periodOption, setPeriodOption] = useState<ReportPeriodOption>("this_month");
  const [customFrom, setCustomFrom] = useState(getTodayLocal());
  const [customTo, setCustomTo] = useState(getTodayLocal());
  const [kindFilter, setKindFilter] = useState<"all" | "expense" | "income">("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "csv" | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [expRes, incRes, goalRes] = await Promise.all([
        expenseService.getExpenses(),
        incomeService.getIncomes(),
        goalService.getGoals(),
      ]);
      setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
      setIncomes(Array.isArray(incRes.data) ? incRes.data : []);
      setGoals(Array.isArray(goalRes.data) ? goalRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const dateRange = useMemo(
    () =>
      periodOption === "custom"
        ? getCustomDateRange(customFrom, customTo)
        : getDateRangeForPreset(periodOption),
    [periodOption, customFrom, customTo]
  );

  const activePeriodLabel = useMemo(() => {
    if (periodOption !== "custom") return periodLabels[periodOption];
    return customFrom === customTo
      ? formatDateDDMMYYYY(customFrom)
      : `${formatDateDDMMYYYY(customFrom)} - ${formatDateDDMMYYYY(customTo)}`;
  }, [periodOption, customFrom, customTo, periodLabels]);

  const { rows, totalIncomes, totalExpenses } = useMemo(() => {
    const expFiltered = expenses.filter((e) => isWithinDateRange(e.date, dateRange));
    const incFiltered = incomes.filter((i) => isWithinDateRange(i.date, dateRange));

    const sumExp = expFiltered.reduce((s, e) => s + Number(e.amount || 0), 0);
    const sumInc = incFiltered.reduce((s, i) => s + Number(i.amount || 0), 0);

    const merged: ReportRow[] = [];
    if (kindFilter === "all" || kindFilter === "expense") {
      for (const e of expFiltered) {
        merged.push({
          id: `exp-${e.id}`,
          date: e.date,
          kind: "expense",
          description: e.description || e.category,
          category: e.category,
          payment_method: e.payment_method,
          amount: Number(e.amount || 0),
          currency: e.currency || currency,
        });
      }
    }
    if (kindFilter === "all" || kindFilter === "income") {
      for (const i of incFiltered) {
        merged.push({
          id: `inc-${i.id}`,
          date: i.date,
          kind: "income",
          description: i.description || i.source,
          category: i.source,
          payment_method: i.payment_method,
          amount: Number(i.amount || 0),
          currency: i.currency || currency,
        });
      }
    }

    merged.sort((a, b) => parseCalendarDate(b.date).getTime() - parseCalendarDate(a.date).getTime());

    return {
      rows: merged,
      totalIncomes: kindFilter === "expense" ? 0 : sumInc,
      totalExpenses: kindFilter === "income" ? 0 : sumExp,
    };
  }, [expenses, incomes, dateRange, kindFilter, currency]);

  const netBalance = totalIncomes - totalExpenses;

  const handleExport = async (format: "pdf" | "csv") => {
    setExporting(format);
    try {
      const payload = {
        periodLabel: activePeriodLabel,
        currency,
        userName: (user?.user_metadata?.full_name as string | undefined) || undefined,
        userEmail: user?.email,
        kindFilter,
        totalIncomes,
        totalExpenses,
        rows,
        goals,
      };
      if (format === "pdf") {
        await exportReportPDF(payload);
      } else {
        await exportReportCSV(payload);
      }
      toast(
        format === "pdf"
          ? isEn
            ? "PDF report opened"
            : "Reporte PDF abierto"
          : isEn
            ? "CSV ready to open or save"
            : "CSV listo para abrir o guardar",
        "success"
      );
    } catch (err) {
      toast(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not generate file."
            : "No se pudo generar el archivo.",
        "error"
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <ArrowLeft size={20} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>{t("reports.title")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={palette.primary}
          />
        }
      >
        <View style={[styles.filterCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Pressable
            onPress={() => setFiltersOpen((v) => !v)}
            style={({ pressed }) => [styles.filterHeader, { opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={styles.filterHeaderLeft}>
              <View style={[styles.filterIcon, { backgroundColor: palette.primarySoft }]}>
                <SlidersHorizontal size={15} color={palette.accentBar} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.filterTitle, { color: palette.text }]}>
                  {isEn ? "Report filters" : "Filtros del reporte"}
                </Text>
                <Text style={[styles.filterSummary, { color: palette.textMuted }]} numberOfLines={1}>
                  {activePeriodLabel} ·{" "}
                  {kindFilter === "all"
                    ? t("reports.typeAll")
                    : kindFilter === "expense"
                      ? t("summary.expenses")
                      : t("summary.incomes")}
                </Text>
              </View>
            </View>
            {filtersOpen ? (
              <ChevronUp size={18} color={palette.textMuted} />
            ) : (
              <ChevronDown size={18} color={palette.textMuted} />
            )}
          </Pressable>

          {filtersOpen ? (
            <View style={[styles.filterBody, { borderTopColor: palette.hairline }]}>
              <SelectField
                label={t("reports.period").toUpperCase()}
                value={periodOption}
                onChange={(v) => setPeriodOption(v as ReportPeriodOption)}
                options={[
                  { value: "this_month", label: periodLabels.this_month },
                  { value: "last_7_days", label: periodLabels.last_7_days },
                  { value: "last_month", label: periodLabels.last_month },
                  { value: "this_year", label: periodLabels.this_year },
                  { value: "all", label: periodLabels.all },
                  { value: "custom", label: periodLabels.custom },
                ]}
              />

              {periodOption === "custom" ? (
                <DateRangeSelector
                  from={customFrom}
                  to={customTo}
                  onChangeFrom={setCustomFrom}
                  onChangeTo={setCustomTo}
                />
              ) : null}

              <SelectField
                label={isEn ? "TRANSACTIONS TO INCLUDE" : "MOVIMIENTOS A INCLUIR"}
                value={kindFilter}
                onChange={(v) => setKindFilter(v as "all" | "expense" | "income")}
                options={[
                  { value: "all", label: kindLabels.all },
                  { value: "expense", label: kindLabels.expense },
                  { value: "income", label: kindLabels.income },
                ]}
              />
            </View>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : (
          <>
            <View
              style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
            >
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                {isEn ? "ACCOUNT STATEMENT" : "ESTADO DE CUENTA"} · {activePeriodLabel.toUpperCase()}
              </Text>

              <View style={styles.statRow}>
                <Text style={[styles.statName, { color: palette.textMuted }]}>
                  {t("summary.incomes")}
                </Text>
                <Text
                  style={[styles.statVal, { color: palette.income, fontFamily: monoFontFamily }]}
                >
                  +{formatCurrency(totalIncomes, currency)}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statName, { color: palette.textMuted }]}>
                  {t("summary.expenses")}
                </Text>
                <Text
                  style={[styles.statVal, { color: palette.expense, fontFamily: monoFontFamily }]}
                >
                  -{formatCurrency(totalExpenses, currency)}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: palette.border }]} />
              <View style={styles.statRow}>
                <Text style={[styles.statBold, { color: palette.text }]}>
                  {t("summary.balance")}
                </Text>
                <Text
                  style={[
                    styles.statBoldVal,
                    {
                      color: netBalance >= 0 ? palette.text : palette.expense,
                      fontFamily: monoFontFamily,
                    },
                  ]}
                >
                  {formatCurrency(netBalance, currency)}
                </Text>
              </View>

              <View style={styles.exportRow}>
                <AppButton
                  label={t("reports.exportPdf")}
                  variant="primary"
                  size="sm"
                  loading={exporting === "pdf"}
                  disabled={exporting !== null}
                  icon={<FileText size={16} color="#FFFFFF" />}
                  onPress={() => handleExport("pdf")}
                  style={styles.flex}
                />
                <AppButton
                  label="CSV / Excel"
                  variant="income"
                  size="sm"
                  loading={exporting === "csv"}
                  disabled={exporting !== null}
                  icon={<FileSpreadsheet size={16} color="#FFFFFF" />}
                  onPress={() => handleExport("csv")}
                  style={styles.flex}
                />
              </View>
            </View>

            <View
              style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
            >
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                {isEn
                  ? `PREVIEW (${rows.length} TRANSACTIONS)`
                  : `VISTA PREVIA (${rows.length} MOVIMIENTOS)`}
              </Text>
              {rows.length === 0 ? (
                <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                  {t("reports.empty")}
                </Text>
              ) : (
                rows.slice(0, 20).map((r) => {
                  const isExp = r.kind === "expense";
                  return (
                    <View
                      key={r.id}
                      style={[styles.previewRow, { borderBottomColor: palette.border }]}
                    >
                      <View style={styles.flex}>
                        <Text style={[styles.rowDesc, { color: palette.text }]} numberOfLines={1}>
                          {r.description}
                        </Text>
                        <Text style={[styles.rowMeta, { color: palette.textMuted }]}>
                          {translateCategoryLabel(r.category, language)} ·{" "}
                          {formatDateDDMMYYYY(r.date)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.rowAmount,
                          {
                            color: isExp ? palette.expense : palette.income,
                            fontFamily: monoFontFamily,
                          },
                        ]}
                      >
                        {isExp ? "-" : "+"}
                        {formatCurrency(r.amount, r.currency)}
                      </Text>
                    </View>
                  );
                })
              )}
              {rows.length > 20 ? (
                <Text style={[styles.moreHint, { color: palette.textMuted }]}>
                  {isEn
                    ? `+ ${rows.length - 20} more transactions included when exporting.`
                    : `+ ${rows.length - 20} movimientos más incluidos al exportar el archivo.`}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.3 },
  container: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  filterCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  filterHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  filterIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  filterTitle: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  filterSummary: {
    fontSize: 12,
    fontFamily: "Manrope_500Medium",
    marginTop: 1,
  },
  filterBody: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rangeRow: {
    flexDirection: "row",
    gap: 10,
  },
  segmented: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  segText: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  loader: { paddingVertical: 48, alignItems: "center" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionLabel: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statName: { fontSize: 13, fontFamily: "Manrope_600SemiBold"},
  statVal: { fontSize: 14, fontFamily: "Manrope_700Bold", fontVariant: ["tabular-nums"] },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  statBold: { fontSize: 15, fontFamily: "Manrope_800ExtraBold"},
  statBoldVal: { fontSize: 17, fontFamily: "Manrope_800ExtraBold", fontVariant: ["tabular-nums"] },
  exportRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  exportBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  exportBtnText: { color: "#FFFFFF", fontSize: 13, fontFamily: "Manrope_700Bold"},
  emptyText: { fontSize: 13 },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  rowDesc: { fontSize: 13, fontFamily: "Manrope_600SemiBold"},
  rowMeta: { fontSize: 11, marginTop: 2 },
  rowAmount: { fontSize: 13, fontFamily: "Manrope_700Bold", fontVariant: ["tabular-nums"] },
  moreHint: { fontSize: 12, textAlign: "center", marginTop: 4 },
});
