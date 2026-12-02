import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Play, Repeat, Search } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { useResetScrollOnFocus } from "@/hooks/useResetScrollOnFocus";
import { categoryService, expenseService, incomeService, recurringService } from "@/services";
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
import { translateCategoryLabel, translatePaymentLabel } from "@/lib/i18n";
import { monoFontFamily } from "@/constants/theme";
import { BrandScreenHeader } from "@/components/fintrack/BrandScreenHeader";
import { CategoryAvatar } from "@/components/fintrack/CategoryAvatar";
import { DateRangeSelector } from "@/components/fintrack/DateRangeSelector";
import { HeaderActionButton } from "@/components/fintrack/HeaderActionButton";
import { TourTarget, subscribeTourStep } from "@/components/fintrack/TourTarget";
import { TimeFilterBar } from "@/components/fintrack/TimeFilterBar";
import { TransactionDetailModal } from "@/components/fintrack/TransactionDetailModal";
import {
  TransactionFormModal,
  TransactionFormValues,
} from "@/components/fintrack/TransactionFormModal";
import {
  RecurringFormModal,
  RecurringFormValues,
} from "@/components/fintrack/RecurringFormModal";
import type { Category, Expense, Income, RecurringExpense, RecurringIncome } from "@/types";

type TxKind = "expense" | "income";
type TxItem = Expense | Income;
type RecItem = RecurringExpense | RecurringIncome;

function getCategoryOrSource(item: TxItem | RecItem, kind: TxKind): string {
  return kind === "expense"
    ? (item as Expense | RecurringExpense).category
    : (item as Income | RecurringIncome).source;
}

interface TransactionsScreenProps {
  kind: TxKind;
}

/**
 * Shared screen for both Gastos and Ingresos tabs (history + recurring + filters + CRUD).
 */
export function TransactionsScreen({ kind }: TransactionsScreenProps) {
  const isExpense = kind === "expense";
  const { palette, currency, dataVersion, notifyDataChanged, language, t } = useApp();
  const isEn = language === "en";
  const { confirm, toast } = useFeedback();
  const listRef = useRef<FlatList<TxItem>>(null);
  const recListRef = useRef<FlatList<RecItem>>(null);
  useResetScrollOnFocus(listRef as React.RefObject<FlatList<unknown> | null>);
  useResetScrollOnFocus(recListRef as React.RefObject<FlatList<unknown> | null>);

  const [tab, setTab] = useState<"history" | "recurring">("history");
  const [preset, setPreset] = useState<TimeFilterPreset>("this_month");
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [customFrom, setCustomFrom] = useState(getTodayLocal());
  const [customTo, setCustomTo] = useState(getTodayLocal());
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<TxItem[]>([]);
  const [recurring, setRecurring] = useState<RecItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<TxItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<TxItem | null>(null);
  const [recModalVisible, setRecModalVisible] = useState(false);
  const [editingRec, setEditingRec] = useState<RecItem | null>(null);

  const accentColor = isExpense ? palette.expense : palette.income;
  const signPrefix = isExpense ? "-" : "+";
  const nounSingular = isEn
    ? isExpense
      ? "expense"
      : "income"
    : isExpense
      ? "gasto"
      : "ingreso";
  const nounCap = isEn
    ? isExpense
      ? "Expense"
      : "Income"
    : isExpense
      ? "Gasto"
      : "Ingreso";
  const nounPlural = isEn
    ? isExpense
      ? "expenses"
      : "income"
    : isExpense
      ? "gastos"
      : "ingresos";

  const loadData = useCallback(
    async (isRefresh = false, runSync = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (runSync) {
          const syncRes = isExpense
            ? await expenseService.syncRecurringExpenses(getTodayLocal())
            : await incomeService.syncRecurringIncomes(getTodayLocal());
          if (syncRes.ok && syncRes.data && syncRes.data.processed_count > 0) {
            setSyncNotice(
              isEn
                ? `Recorded ${syncRes.data.processed_count} due recurring ${nounSingular}(s).`
                : `Se registraron ${syncRes.data.processed_count} ${nounSingular}(s) recurrente(s) vencido(s).`
            );
          }
        }

        const [txRes, recRes, catRes] = await Promise.all([
          isExpense ? expenseService.getExpenses() : incomeService.getIncomes(),
          isExpense
            ? recurringService.getRecurringExpenses()
            : recurringService.getRecurringIncomes(),
          categoryService.getCategories(kind),
        ]);

        setItems(Array.isArray(txRes.data) ? txRes.data : []);
        setRecurring(Array.isArray(recRes.data) ? recRes.data : []);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isExpense, kind, nounSingular]
  );

  useEffect(() => {
    if (!isExpense) return;
    let openedByTour = false;
    return subscribeTourStep((stepKey) => {
      if (stepKey === "expense-add") {
        setTab("history");
        if (openedByTour) {
          setModalVisible(false);
          setRecModalVisible(false);
          openedByTour = false;
        }
      } else if (stepKey === "expense-form") {
        setTab("history");
        setEditing(null);
        setRecModalVisible(false);
        setModalVisible(true);
        openedByTour = true;
      } else if (stepKey === "expense-fixed-ask") {
        if (openedByTour) {
          setModalVisible(false);
          setRecModalVisible(false);
          openedByTour = false;
        }
        setTab("recurring");
      } else if (stepKey === "expense-fixed-form") {
        setTab("recurring");
        setEditingRec(null);
        setModalVisible(false);
        setRecModalVisible(true);
        openedByTour = true;
      } else if (openedByTour) {
        setModalVisible(false);
        setRecModalVisible(false);
        openedByTour = false;
      }
    });
  }, [isExpense]);

  useEffect(() => {
    loadData(false, true);
  }, [loadData, dataVersion]);

  const dateRange = useMemo(
    () =>
      useCustomRange ? getCustomDateRange(customFrom, customTo) : getDateRangeForPreset(preset),
    [useCustomRange, customFrom, customTo, preset]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => isWithinDateRange(item.date, dateRange))
      .filter((item) => {
        if (!q) return true;
        const cat = getCategoryOrSource(item, kind);
        return (
          item.description.toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q) ||
          item.payment_method.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => parseCalendarDate(b.date).getTime() - parseCalendarDate(a.date).getTime());
  }, [items, dateRange, search, kind]);

  const totalFiltered = useMemo(
    () => filteredItems.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filteredItems]
  );

  const handleSave = async (values: TransactionFormValues, editingId?: string) => {
    const res = isExpense
      ? editingId
        ? await expenseService.updateExpense(editingId, {
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            category: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          })
        : await expenseService.createExpense({
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            category: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          })
      : editingId
        ? await incomeService.updateIncome(editingId, {
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            source: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          })
        : await incomeService.createIncome({
            amount: values.amount,
            currency: values.currency,
            description: values.description,
            source: values.categoryOrSource,
            date: values.date,
            payment_method: values.payment_method,
          });

    if (!res.ok) {
      return {
        error:
          res.error ||
          (isEn ? `Could not save ${nounSingular}.` : `No se pudo guardar el ${nounSingular}.`),
      };
    }
    notifyDataChanged();
    if (!isWithinDateRange(values.date, dateRange)) {
      setUseCustomRange(false);
      setPreset("all");
      toast(
        isEn
          ? `${nounCap} saved (${formatDateDDMMYYYY(values.date)}) · Showing "All" so you can see it`
          : `${nounCap} guardado (${formatDateDDMMYYYY(values.date)}) · Mostrando "Todo" para que lo veas`,
        "info"
      );
    } else {
      toast(
        editingId
          ? isEn
            ? `${nounCap} updated`
            : `${nounCap} actualizado`
          : isEn
            ? `${nounCap} saved`
            : `${nounCap} guardado`,
        "success"
      );
    }
    return {};
  };

  const handleDelete = async (id: string) => {
    const res = isExpense
      ? await expenseService.deleteExpense(id)
      : await incomeService.deleteIncome(id);
    if (!res.ok) {
      return {
        error:
          res.error ||
          (isEn ? `Could not delete ${nounSingular}.` : `No se pudo eliminar el ${nounSingular}.`),
      };
    }
    notifyDataChanged();
    return {};
  };

  const handleSaveRecurring = async (values: RecurringFormValues, editingId?: string) => {
    const base = {
      description: values.description,
      amount: values.amount,
      currency: values.currency,
      payment_method: values.payment_method,
      frequency: values.frequency,
      biweekly_type: values.biweekly_type,
      billing_day: values.billing_day,
      start_date: values.start_date,
      is_active: values.is_active,
      auto_register: values.auto_register,
    };

    const res = isExpense
      ? editingId
        ? await recurringService.updateRecurringExpense(editingId, {
            ...base,
            category: values.categoryOrSource,
          })
        : await recurringService.createRecurringExpense({
            ...base,
            category: values.categoryOrSource,
          })
      : editingId
        ? await recurringService.updateRecurringIncome(editingId, {
            ...base,
            source: values.categoryOrSource,
          })
        : await recurringService.createRecurringIncome({
            ...base,
            source: values.categoryOrSource,
          });

    if (!res.ok) return { error: res.error || `No se pudo guardar el ${nounSingular} fijo.` };
    notifyDataChanged();
    return {};
  };

  const handleDeleteRecurring = async (id: string) => {
    const res = isExpense
      ? await recurringService.deleteRecurringExpense(id)
      : await recurringService.deleteRecurringIncome(id);
    if (!res.ok) return { error: res.error || `No se pudo eliminar el ${nounSingular} fijo.` };
    notifyDataChanged();
    return {};
  };

  const handleExecuteRecurring = (item: RecItem) => {
    confirm({
      title: isEn ? "Record now" : "Registrar ahora",
      message: isEn
        ? `Record "${item.description}" for ${formatCurrency(item.amount, item.currency)} today?`
        : `¿Registrar "${item.description}" por ${formatCurrency(item.amount, item.currency)} hoy?`,
      confirmLabel: isEn ? "Record" : "Registrar",
      onConfirm: async () => {
        const res = isExpense
          ? await recurringService.executeRecurringExpenseNow(item.id)
          : await recurringService.executeRecurringIncomeNow(item.id);
        if (res.ok) {
          toast(isEn ? `${nounCap} recorded` : `${nounCap} registrado`, "success");
          notifyDataChanged();
        } else {
          toast(
            res.error ||
              (isEn
                ? `Could not run recurring ${nounSingular}.`
                : `No se pudo ejecutar el ${nounSingular} recurrente.`),
            "error"
          );
        }
      },
    });
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <BrandScreenHeader
          title={isExpense ? t("tx.expensesTitle") : t("tx.incomesTitle")}
          subtitle={isExpense ? t("tx.expensesSubtitle") : t("tx.incomesSubtitle")}
          rightSlot={
            <TourTarget id={`${kind}-add-btn`}>
              <HeaderActionButton
                label={
                  tab === "recurring"
                    ? t("tx.newRecurring")
                    : isExpense
                      ? t("tx.newExpense")
                      : t("tx.newIncome")
                }
                tone={kind}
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
            </TourTarget>
          }
        />

        <View style={styles.headerBlock}>
          <TourTarget id={`${kind}-tabs`}>
          <View
            style={[
              styles.segmented,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Pressable
              onPress={() => setTab("history")}
              style={[styles.segBtn, tab === "history" && { backgroundColor: palette.primary }]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: tab === "history" ? palette.primaryText : palette.textMuted },
                ]}
              >
                {t("tx.tabMovements")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("recurring")}
              style={[styles.segBtn, tab === "recurring" && { backgroundColor: palette.primary }]}
            >
              <Repeat
                size={14}
                color={tab === "recurring" ? palette.primaryText : palette.textMuted}
              />
              <Text
                style={[
                  styles.segText,
                  { color: tab === "recurring" ? palette.primaryText : palette.textMuted },
                ]}
              >
                {t("tx.tabFixed")} ({recurring.length})
              </Text>
            </Pressable>
          </View>
          </TourTarget>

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
                <DateRangeSelector
                  from={customFrom}
                  to={customTo}
                  onChangeFrom={setCustomFrom}
                  onChangeTo={setCustomTo}
                />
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
                  placeholder={
                    isExpense ? t("tx.searchExpense") : t("tx.searchIncome")
                  }
                  placeholderTextColor={palette.textMuted}
                  style={[styles.searchInput, { color: palette.text }]}
                />
              </View>
              <View style={styles.totalBar}>
                <Text style={[styles.totalLabel, { color: palette.textMuted }]}>
                  {filteredItems.length}{" "}
                  {filteredItems.length === 1
                    ? isEn
                      ? "record"
                      : "registro"
                    : isEn
                      ? "records"
                      : "registros"}
                </Text>
                <Text
                  style={[
                    styles.totalAmount,
                    { color: accentColor, fontFamily: monoFontFamily },
                  ]}
                >
                  {signPrefix}
                  {formatCurrency(totalFiltered, currency)}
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
            ref={listRef}
            data={filteredItems}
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
                {isExpense ? t("tx.emptyExpenses") : t("tx.emptyIncomes")}
              </Text>
            }
            renderItem={({ item }) => {
              const cat = getCategoryOrSource(item, kind);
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
                  <CategoryAvatar category={cat} categories={categories} size="md" />
                  <View style={styles.itemBody}>
                    <Text style={[styles.itemDesc, { color: palette.text }]} numberOfLines={1}>
                      {item.description || translateCategoryLabel(cat, language)}
                    </Text>
                    <Text style={[styles.itemMeta, { color: palette.textMuted }]} numberOfLines={1}>
                      {translateCategoryLabel(cat, language)} ·{" "}
                      {translatePaymentLabel(item.payment_method, language)} ·{" "}
                      {formatDateDDMMYYYY(item.date)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.itemAmount,
                      { color: accentColor, fontFamily: monoFontFamily },
                    ]}
                  >
                    {signPrefix}
                    {formatCurrency(Number(item.amount || 0), item.currency || currency)}
                  </Text>
                </Pressable>
              );
            }}
          />
        ) : (
          <FlatList
            ref={recListRef}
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
                {t("tx.emptyFixed")}
              </Text>
            }
            renderItem={({ item }) => {
              const due = formatDueDateLabel(item.next_due_date, language);
              const cat = getCategoryOrSource(item, kind);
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
                    <CategoryAvatar category={cat} categories={categories} size="md" />
                    <View style={styles.itemBody}>
                      <Text style={[styles.itemDesc, { color: palette.text }]} numberOfLines={1}>
                        {item.description}{" "}
                        {!item.is_active ? (isEn ? "(Paused)" : "(Pausado)") : ""}
                      </Text>
                      <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                        {translateCategoryLabel(cat, language)} ·{" "}
                        {formatFrequencyLabel(
                          item.frequency,
                          item.biweekly_type,
                          item.billing_day,
                          language
                        )}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.itemAmount,
                        { color: accentColor, fontFamily: monoFontFamily },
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
                        {isEn ? "Next:" : "Próximo:"} {due.label}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleExecuteRecurring(item)}
                      style={[styles.execBtn, { backgroundColor: palette.primarySoft }]}
                    >
                      <Play size={14} color={palette.primary} />
                      <Text style={[styles.execText, { color: palette.primary }]}>
                        {isEn ? "Run" : "Ejecutar"}
                      </Text>
                    </Pressable>
                  </View>
                </Pressable>
              );
            }}
          />
        )}

        <RecurringFormModal
          visible={recModalVisible}
          kind={kind}
          editingItem={editingRec}
          categories={categories}
          onClose={() => setRecModalVisible(false)}
          onSave={handleSaveRecurring}
          onDelete={handleDeleteRecurring}
        />

        <TransactionDetailModal
          visible={Boolean(selectedDetail)}
          kind={kind}
          item={selectedDetail}
          categories={categories}
          onClose={() => setSelectedDetail(null)}
          onEdit={(item) => {
            setEditing(item);
            setModalVisible(true);
          }}
          onDelete={handleDelete}
        />

        <TransactionFormModal
          visible={modalVisible}
          kind={kind}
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
    paddingVertical: 8,
  },
  totalBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },
  totalLabel: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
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
    marginTop: 48,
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
    fontSize: 15,
    fontFamily: "Manrope_700Bold",
  },
  itemMeta: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  itemAmount: {
    fontSize: 15,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  recCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  recTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  recFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dueText: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
  },
  execBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: 10,
  },
  execText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
});
