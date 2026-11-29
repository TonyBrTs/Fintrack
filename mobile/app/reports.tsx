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
import { ArrowLeft, FileSpreadsheet, FileText } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { expenseService, incomeService } from "@/services";
import {
  formatCurrency,
  formatDateDDMMYYYY,
  getDateRangeForPreset,
  isWithinDateRange,
  parseCalendarDate,
  TimeFilterPreset,
} from "@/lib/format";
import { exportReportCSV, exportReportPDF, ReportRow } from "@/lib/reportExport";
import { monoFontFamily } from "@/constants/theme";
import { TimeFilterBar } from "@/components/fintrack/TimeFilterBar";
import type { Expense, Income } from "@/types";

const PERIOD_LABELS: Record<TimeFilterPreset, string> = {
  this_month: "Este mes",
  last_7_days: "Últimos 7 días",
  last_month: "Mes pasado",
  this_year: "Este año",
  all: "Todo el historial",
};

export default function ReportsScreen() {
  const { palette, currency } = useApp();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const router = useRouter();

  const [preset, setPreset] = useState<TimeFilterPreset>("this_month");
  const [kindFilter, setKindFilter] = useState<"all" | "expense" | "income">("all");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "csv" | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [expRes, incRes] = await Promise.all([
        expenseService.getExpenses(),
        incomeService.getIncomes(),
      ]);
      setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
      setIncomes(Array.isArray(incRes.data) ? incRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const dateRange = useMemo(() => getDateRangeForPreset(preset), [preset]);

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
        periodLabel: PERIOD_LABELS[preset],
        currency,
        userEmail: user?.email,
        totalIncomes,
        totalExpenses,
        rows,
      };
      if (format === "pdf") {
        await exportReportPDF(payload);
      } else {
        await exportReportCSV(payload);
      }
      toast(format === "pdf" ? "PDF listo para compartir" : "CSV listo para compartir", "success");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "No se pudo generar el archivo.",
        "error"
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <ArrowLeft size={20} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>Reportes</Text>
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
        <TimeFilterBar value={preset} onChange={setPreset} />

        <View style={[styles.segmented, { backgroundColor: palette.card, borderColor: palette.border }]}>
          {(
            [
              { key: "all", label: "Todos" },
              { key: "expense", label: "Gastos" },
              { key: "income", label: "Ingresos" },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.key}
              onPress={() => setKindFilter(opt.key)}
              style={[styles.segBtn, kindFilter === opt.key && { backgroundColor: palette.primary }]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: kindFilter === opt.key ? palette.primaryText : palette.textMuted },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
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
                ESTADO DE CUENTA · {PERIOD_LABELS[preset].toUpperCase()}
              </Text>

              <View style={styles.statRow}>
                <Text style={[styles.statName, { color: palette.textMuted }]}>Ingresos</Text>
                <Text
                  style={[styles.statVal, { color: palette.income, fontFamily: monoFontFamily }]}
                >
                  +{formatCurrency(totalIncomes, currency)}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statName, { color: palette.textMuted }]}>Gastos</Text>
                <Text
                  style={[styles.statVal, { color: palette.expense, fontFamily: monoFontFamily }]}
                >
                  -{formatCurrency(totalExpenses, currency)}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: palette.border }]} />
              <View style={styles.statRow}>
                <Text style={[styles.statBold, { color: palette.text }]}>Balance Neto</Text>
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
                <Pressable
                  onPress={() => handleExport("pdf")}
                  disabled={exporting !== null}
                  style={[styles.exportBtn, { backgroundColor: palette.primary }]}
                >
                  {exporting === "pdf" ? (
                    <ActivityIndicator color={palette.primaryText} size="small" />
                  ) : (
                    <>
                      <FileText size={16} color={palette.primaryText} />
                      <Text style={[styles.exportBtnText, { color: palette.primaryText }]}>
                        Exportar PDF
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => handleExport("csv")}
                  disabled={exporting !== null}
                  style={[
                    styles.exportBtn,
                    { backgroundColor: palette.incomeSoft, borderColor: palette.income, borderWidth: 1 },
                  ]}
                >
                  {exporting === "csv" ? (
                    <ActivityIndicator color={palette.income} size="small" />
                  ) : (
                    <>
                      <FileSpreadsheet size={16} color={palette.income} />
                      <Text style={[styles.exportBtnText, { color: palette.income }]}>
                        CSV / Excel
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>

            <View
              style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
            >
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                VISTA PREVIA ({rows.length} MOVIMIENTOS)
              </Text>
              {rows.length === 0 ? (
                <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                  No hay movimientos para exportar en este período.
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
                          {r.category} · {formatDateDDMMYYYY(r.date)}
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
                  + {rows.length - 20} movimientos más incluidos al exportar el archivo.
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
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  container: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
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
  segText: { fontSize: 13, fontWeight: "700" },
  loader: { paddingVertical: 48, alignItems: "center" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.7 },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statName: { fontSize: 13, fontWeight: "600" },
  statVal: { fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  statBold: { fontSize: 15, fontWeight: "800" },
  statBoldVal: { fontSize: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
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
  exportBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  emptyText: { fontSize: 13 },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  rowDesc: { fontSize: 13, fontWeight: "600" },
  rowMeta: { fontSize: 11, marginTop: 2 },
  rowAmount: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  moreHint: { fontSize: 12, textAlign: "center", marginTop: 4 },
});
