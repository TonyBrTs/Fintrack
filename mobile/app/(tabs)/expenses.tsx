import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Play, Plus, Repeat, Search } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { categoryService, expenseService, recurringService } from "@/services";
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatDueDateLabel,
  formatFrequencyLabel,
  getCustomDateRange,
  getDateRangeForPreset,
  getTodayLocal,
  isWithinDateRange,
  parseCalendarDate,
  TimeFilterPreset,
} from "@/lib/format";
import { getCategoryHex, monoFontFamily } from "@/constants/theme";
import { TimeFilterBar } from "@/components/fintrack/TimeFilterBar";
import { AppButton } from "@/components/fintrack/AppButton";
import { BrandScreenHeader } from "@/components/fintrack/BrandScreenHeader";
import { DatePickerField } from "@/components/fintrack/DatePickerField";
import { HeaderActionButton } from "@/components/fintrack/HeaderActionButton";
import { TransactionDetailModal } from "@/components/fintrack/TransactionDetailModal";
import {
  TransactionFormModal,
  TransactionFormValues,
} from "@/components/fintrack/TransactionFormModal";
import {
  RecurringFormModal,
  RecurringFormValues,
} from "@/components/fintrack/RecurringFormModal";
import type { Category, Expense, RecurringExpense } from "@/types";

export default function ExpensesScreen() {
  const { palette, currency, dataVersion, notifyDataChanged } = useApp();
  const { confirm, toast } = useFeedback();

  const [tab, setTab] = useState<"history" | "recurring">("history");
  const [preset, setPreset] = useState<TimeFilterPreset>("this_month");
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [customFrom, setCustomFrom] = useState(getTodayLocal());
  const [customTo, setCustomTo] = useState(getTodayLocal());
  const [search, setSearch] = useState("");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Expense | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [recModalVisible, setRecModalVisible] = useState(false);
  const [editingRec, setEditingRec] = useState<RecurringExpense | null>(null);

  const loadData = useCallback(async (isRefresh = false, runSync = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      if (runSync) {
        const syncRes = await expenseService.syncRecurringExpenses(getTodayLocal());
        if (syncRes.ok && syncRes.data && syncRes.data.processed_count > 0) {
          setSyncNotice(
            `Se registraron ${syncRes.data.processed_count} gasto(s) recurrente(s) vencido(s).`
          );
        }
      }

      const [expRes, recRes, catRes] = await Promise.all([
        expenseService.getExpenses(),
        recurringService.getRecurringExpenses(),
        categoryService.getCategories("expense"),
      ]);

      setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
      setRecurring(Array.isArray(recRes.data) ? recRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false, true);
  }, [loadData, dataVersion]);

  const dateRange = useMemo(
    () => (useCustomRange ? getCustomDateRange(customFrom, customTo) : getDateRangeForPreset(preset)),
    [useCustomRange, customFrom, customTo, preset]
  );

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses
      .filter((e) => isWithinDateRange(e.date, dateRange))
      .filter(
        (e) =>
          !q ||
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.payment_method.toLowerCase().includes(q)
      )
      .sort((a, b) => parseCalendarDate(b.date).getTime() - parseCalendarDate(a.date).getTime());
  }, [expenses, dateRange, search]);

  const totalFiltered = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const handleSave = async (values: TransactionFormValues, editingId?: string) => {
    const payload = {
      amount: values.amount,
      currency: values.currency,
      description: values.description,
      category: values.categoryOrSource,
      date: values.date,
      payment_method: values.payment_method,
    };

    const res = editingId
      ? await expenseService.updateExpense(editingId, payload)
      : await expenseService.createExpense(payload);

    if (!res.ok) return { error: res.error || "No se pudo guardar el gasto." };
    notifyDataChanged();
    if (!isWithinDateRange(values.date, dateRange)) {
      setUseCustomRange(false);
      setPreset("all");
      toast(
        `Gasto guardado (${formatDateDDMMYYYY(values.date)}) · Mostrando "Todo" para que lo veas`,
        "info"
      );
    } else {
      toast(editingId ? "Gasto actualizado" : "Gasto guardado", "success");
    }
    return {};
  };

  const handleDelete = async (id: string) => {
    const res = await expenseService.deleteExpense(id);
    if (!res.ok) return { error: res.error || "No se pudo eliminar el gasto." };
    notifyDataChanged();
    return {};
  };

  const handleSaveRecurring = async (values: RecurringFormValues, editingId?: string) => {
    const payload = {
      description: values.description,
      amount: values.amount,
      currency: values.currency,
      category: values.categoryOrSource,
      payment_method: values.payment_method,
      frequency: values.frequency,
      biweekly_type: values.biweekly_type,
      billing_day: values.billing_day,
      start_date: values.start_date,
      is_active: values.is_active,
      auto_register: values.auto_register,
    };
    const res = editingId
      ? await recurringService.updateRecurringExpense(editingId, payload)
      : await recurringService.createRecurringExpense(payload);
    if (!res.ok) return { error: res.error || "No se pudo guardar el gasto fijo." };
    notifyDataChanged();
    return {};
  };

  const handleDeleteRecurring = async (id: string) => {
    const res = await recurringService.deleteRecurringExpense(id);
    if (!res.ok) return { error: res.error || "No se pudo eliminar el gasto fijo." };
    notifyDataChanged();
    return {};
  };

  const handleExecuteRecurring = (item: RecurringExpense) => {
    confirm({
      title: "Registrar ahora",
      message: `¿Registrar "${item.description}" por ${formatCurrency(item.amount, item.currency)} hoy?`,
      confirmLabel: "Registrar",
      onConfirm: async () => {
        const res = await recurringService.executeRecurringExpenseNow(item.id);
        if (res.ok) {
          toast("Gasto registrado", "success");
          notifyDataChanged();
        } else {
          toast(res.error || "No se pudo ejecutar el gasto recurrente.", "error");
        }
      },
    });
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
      <BrandScreenHeader
        title="Gastos"
        subtitle="CONTROL DE SALIDAS"
        rightSlot={
          <HeaderActionButton
            label={tab === "recurring" ? "Nuevo fijo" : "Nuevo gasto"}
            tone="expense"
            onPress={() => {
              if (tab === "recurring") {
                setEditingRec(null);
                setRecModalVisible(true);
              } else {
                setEditing(null);
                setModalVisible(true);
              }
            }}
          />
        }
      />
      <View style={styles.headerBlock}>

        <View style={[styles.segmented, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Pressable
            onPress={() => setTab("history")}
            style={[styles.segBtn, tab === "history" && { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.segText, { color: tab === "history" ? palette.primaryText : palette.textMuted }]}>
              Movimientos
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("recurring")}
            style={[styles.segBtn, tab === "recurring" && { backgroundColor: palette.primary }]}
          >
            <Repeat size={14} color={tab === "recurring" ? palette.primaryText : palette.textMuted} />
            <Text style={[styles.segText, { color: tab === "recurring" ? palette.primaryText : palette.textMuted }]}>
              Fijos ({recurring.length})
            </Text>
          </Pressable>
        </View>

        {syncNotice ? (
          <View style={[styles.noticeBox, { backgroundColor: palette.primarySoft }]}>
            <Text style={[styles.noticeText, { color: palette.primary }]}>{syncNotice}</Text>
          </View>
        ) : null}

        {tab === "history" ? (
          <>
            <TimeFilterBar
              value={preset}
              onChange={(next) => {
                setUseCustomRange(false);
                setPreset(next);
              }}
              showCustom
              isCustomActive={useCustomRange}
              onSelectCustom={() => setUseCustomRange(true)}
            />
            {useCustomRange ? (
              <View style={styles.rangeRow}>
                <DatePickerField
                  compact
                  label="DESDE"
                  value={customFrom}
                  onChange={(next) => {
                    setCustomFrom(next);
                    if (next > customTo) setCustomTo(next);
                  }}
                />
                <DatePickerField
                  compact
                  label="HASTA"
                  value={customTo}
                  onChange={(next) => {
                    setCustomTo(next);
                    if (next < customFrom) setCustomFrom(next);
                  }}
                />
              </View>
            ) : null}
            <View
              style={[
                styles.searchRow,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Search size={16} color={palette.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar descripción, categoría o método..."
                placeholderTextColor={palette.textMuted}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>
            <View
              style={[
                styles.totalStrip,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.totalLabel, { color: palette.textMuted }]}>
                TOTAL ({filteredExpenses.length})
              </Text>
              <Text
                style={[
                  styles.totalAmount,
                  { color: palette.expense, fontFamily: monoFontFamily },
                ]}
              >
                -{formatCurrency(totalFiltered, currency)}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={palette.primary} />
        </View>
      ) : tab === "history" ? (
        <FlatList
          data={filteredExpenses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true, false)}
              tintColor={palette.primary}
            />
          }
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              No hay gastos para mostrar en este período.
            </Text>
          }
          renderItem={({ item }) => {
            const dot = getCategoryHex(item.category, categories);
            return (
              <Pressable
                onPress={() => setSelectedDetail(item)}
                style={({ pressed }) => [
                  styles.itemCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={[styles.catBar, { backgroundColor: dot }]} />
                <View style={styles.itemBody}>
                  <Text style={[styles.itemDesc, { color: palette.text }]} numberOfLines={1}>
                    {item.description || item.category}
                  </Text>
                  <Text style={[styles.itemMeta, { color: palette.textMuted }]} numberOfLines={1}>
                    {item.category} · {item.payment_method} · {formatDateDDMMYYYY(item.date)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.itemAmount,
                    { color: palette.expense, fontFamily: monoFontFamily },
                  ]}
                >
                  -{formatCurrency(Number(item.amount || 0), item.currency || currency)}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          data={recurring}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true, true)}
              tintColor={palette.primary}
            />
          }
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              No tienes gastos fijos programados aún.
            </Text>
          }
          renderItem={({ item }) => {
            const due = formatDueDateLabel(item.next_due_date);
            return (
              <Pressable
                onPress={() => {
                  setEditingRec(item);
                  setRecModalVisible(true);
                }}
                style={({ pressed }) => [
                  styles.recCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                    opacity: !item.is_active ? 0.6 : pressed ? 0.9 : 1,
                  },
                ]}
              >
                <View style={styles.recTop}>
                  <View style={styles.itemBody}>
                    <Text style={[styles.itemDesc, { color: palette.text }]} numberOfLines={1}>
                      {item.description} {!item.is_active ? "(Pausado)" : ""}
                    </Text>
                    <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                      {item.category} · {formatFrequencyLabel(item.frequency, item.biweekly_type, item.billing_day)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.itemAmount,
                      { color: palette.expense, fontFamily: monoFontFamily },
                    ]}
                  >
                    {formatCurrency(item.amount, item.currency || currency)}
                  </Text>
                </View>

                <View style={styles.recFooter}>
                  <View
                    style={[
                      styles.dueBadge,
                      { backgroundColor: due.urgent ? palette.warningSoft : palette.inputBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dueText,
                        { color: due.urgent ? palette.warning : palette.textMuted },
                      ]}
                    >
                      Próximo: {due.label}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleExecuteRecurring(item)}
                    style={[styles.execBtn, { backgroundColor: palette.primarySoft }]}
                  >
                    <Play size={14} color={palette.primary} />
                    <Text style={[styles.execText, { color: palette.primary }]}>Ejecutar</Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <RecurringFormModal
        visible={recModalVisible}
        kind="expense"
        editingItem={editingRec}
        categories={categories}
        onClose={() => setRecModalVisible(false)}
        onSave={handleSaveRecurring}
        onDelete={handleDeleteRecurring}
      />

      <TransactionDetailModal
        visible={Boolean(selectedDetail)}
        kind="expense"
        item={selectedDetail}
        categories={categories}
        onClose={() => setSelectedDetail(null)}
        onEdit={(item) => {
          setEditing(item as Expense);
          setModalVisible(true);
        }}
        onDelete={handleDelete}
      />

      <TransactionFormModal
        visible={modalVisible}
        kind="expense"
        editingItem={editing}
        categories={categories}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.4,
  },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  segText: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  noticeBox: {
    borderRadius: 10,
    padding: 10,
  },
  noticeText: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
  rangeRow: {
    flexDirection: "row",
    gap: 10,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Manrope_400Regular",
  },
  totalStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  totalLabel: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.7,
  },
  totalAmount: {
    fontSize: 16,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 14,
    fontFamily: "Manrope_400Regular",
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  catBar: {
    width: 4,
    height: 36,
    borderRadius: 2,
  },
  itemBody: {
    flex: 1,
    gap: 3,
  },
  itemDesc: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  itemMeta: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  itemAmount: {
    fontSize: 14,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  recCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  recTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  recFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dueText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  execBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  execText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
});
