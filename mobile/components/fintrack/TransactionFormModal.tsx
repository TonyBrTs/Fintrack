import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { AlignLeft, ArrowDownLeft, ArrowUpRight, Trash2, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import { useFeedback } from "@/contexts/FeedbackContext";
import { DatePickerField } from "@/components/fintrack/DatePickerField";
import { SelectField } from "@/components/fintrack/SelectField";
import { TourGuideBanner } from "@/components/fintrack/TourGuideBanner";
import {
  subscribeTourStep,
  triggerTourFinish,
  triggerTourNext,
  triggerTourPrev,
} from "@/components/fintrack/TourTarget";
import { AppButton } from "@/components/fintrack/AppButton";
import {
  formatLiveNumber,
  getCurrencySymbol,
  getTodayLocal,
  parseCalendarDate,
  parseLiveNumber,
} from "@/lib/format";
import { translateCategoryLabel, translatePaymentLabel } from "@/lib/i18n";
import { CATEGORY_HEX, getCategoryHex, monoFontFamily } from "@/constants/theme";
import { paymentMethodService } from "@/services";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_SOURCES,
  PAYMENT_METHODS,
  formatPaymentMethodLabel,
  type Category,
  type Expense,
  type Income,
  type PaymentMethodRecord,
} from "@/types";

export interface TransactionFormValues {
  amount: number;
  currency: string;
  description: string;
  categoryOrSource: string;
  date: string;
  payment_method: string;
}

interface TransactionFormModalProps {
  visible: boolean;
  kind: "expense" | "income";
  editingItem?: Expense | Income | null;
  categories: Category[];
  onClose: () => void;
  onSave: (values: TransactionFormValues, editingId?: string) => Promise<{ error?: string }>;
  onDelete?: (id: string) => Promise<{ error?: string }>;
}

function toISODateString(dateInput?: string | Date): string {
  if (!dateInput) return getTodayLocal();
  const d = parseCalendarDate(dateInput);
  if (isNaN(d.getTime())) return getTodayLocal();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function TransactionFormModal({
  visible,
  kind,
  editingItem,
  categories,
  onClose,
  onSave,
  onDelete,
}: TransactionFormModalProps) {
  const { palette, isDark, currency, language, t } = useApp();
  const isEn = language === "en";
  const insets = useSafeAreaInsets();
  const { confirm } = useFeedback();
  const isExpense = kind === "expense";
  const accent = isExpense ? palette.expense : palette.income;

  const [amountText, setAmountText] = useState("");
  const [description, setDescription] = useState("");
  const [categoryOrSource, setCategoryOrSource] = useState(isExpense ? "Alimentación" : "Salario");
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [dateStr, setDateStr] = useState(getTodayLocal());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tourActive, setTourActive] = useState(false);
  const [customMethods, setCustomMethods] = useState<PaymentMethodRecord[]>([]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    paymentMethodService
      .getPaymentMethods()
      .then((res) => {
        if (active && Array.isArray(res.data)) setCustomMethods(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const paymentOptions = React.useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ value: string; label: string; color?: string }> = [];
    for (const m of customMethods) {
      const val = formatPaymentMethodLabel(m.name, m.last4);
      if (seen.has(val)) continue;
      seen.add(val);
      list.push({
        value: val,
        label: val,
        color: CATEGORY_HEX[m.color || "blue"],
      });
    }
    for (const pm of PAYMENT_METHODS) {
      if (seen.has(pm)) continue;
      seen.add(pm);
      list.push({ value: pm, label: translatePaymentLabel(pm, language) });
    }
    if (paymentMethod && !seen.has(paymentMethod)) {
      list.unshift({
        value: paymentMethod,
        label: translatePaymentLabel(paymentMethod, language),
      });
    }
    return list;
  }, [customMethods, language, paymentMethod]);

  useEffect(() => {
    return subscribeTourStep((step) => {
      setTourActive(isExpense && step === "expense-form");
    });
  }, [isExpense]);

  const optionNames = React.useMemo(() => {
    const defaults = isExpense ? [...DEFAULT_EXPENSE_CATEGORIES] : [...DEFAULT_INCOME_SOURCES];
    const matching = categories.filter((c) => c.type === kind);
    const customFirst = matching.filter((c) => !c.is_default).map((c) => c.name);
    const systemCats = matching.filter((c) => c.is_default).map((c) => c.name);
    return Array.from(new Set([...customFirst, ...systemCats, ...defaults]));
  }, [categories, isExpense, kind]);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingItem) {
      setAmountText(formatLiveNumber(String(editingItem.amount ?? "")));
      setDescription(editingItem.description ?? "");
      const cat = isExpense
        ? (editingItem as Expense).category
        : (editingItem as Income).source;
      setCategoryOrSource(cat || optionNames[0]);
      setPaymentMethod(editingItem.payment_method || PAYMENT_METHODS[0]);
      setDateStr(toISODateString(editingItem.date));
    } else {
      setAmountText("");
      setDescription("");
      setCategoryOrSource(optionNames[0] || (isExpense ? "Alimentación" : "Salario"));
      setPaymentMethod(PAYMENT_METHODS[0]);
      setDateStr(getTodayLocal());
    }
  }, [visible, editingItem, isExpense, optionNames]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    const parsedAmount = parseLiveNumber(amountText);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg(
        isEn ? "Enter a valid amount greater than 0." : "Ingresa un monto válido mayor a 0."
      );
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      setErrorMsg(
        isEn ? "Use the YYYY-MM-DD date format." : "Usa el formato de fecha AAAA-MM-DD."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(
        {
          amount: parsedAmount,
          currency: editingItem?.currency || currency,
          description: description.trim() || categoryOrSource,
          categoryOrSource,
          date: dateStr.trim(),
          payment_method: paymentMethod,
        },
        editingItem?.id
      );

      if (res.error) {
        setErrorMsg(res.error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!editingItem || !onDelete) return;
    confirm({
      title: isEn
        ? isExpense
          ? "Delete expense"
          : "Delete income"
        : isExpense
          ? "Eliminar gasto"
          : "Eliminar ingreso",
      message: isEn ? "This action cannot be undone." : "Esta acción no se puede deshacer.",
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await onDelete(editingItem.id);
          if (res.error) {
            setErrorMsg(res.error);
          } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
            onClose();
          }
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const title = editingItem
    ? isEn
      ? isExpense
        ? "Edit expense"
        : "Edit income"
      : isExpense
        ? "Editar gasto"
        : "Editar ingreso"
    : isEn
      ? isExpense
        ? "Add expense"
        : "Add income"
      : isExpense
        ? "Registrar gasto"
        : "Registrar ingreso";

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
          </View>
          <View style={[styles.header, { borderBottomColor: palette.hairline }]}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerBadge,
                  {
                    backgroundColor: isExpense ? palette.expenseSoft : palette.incomeSoft,
                    borderColor: isExpense
                      ? "rgba(244, 63, 94, 0.30)"
                      : "rgba(16, 185, 129, 0.30)",
                  },
                ]}
              >
                {isExpense ? (
                  <ArrowUpRight size={18} color={palette.expense} strokeWidth={2.5} />
                ) : (
                  <ArrowDownLeft size={18} color={palette.income} strokeWidth={2.5} />
                )}
              </View>
              <View>
                <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  {isEn
                    ? isExpense
                      ? "Record an outflow in your balance"
                      : "Add an inflow to your balance"
                    : isExpense
                      ? "Registra una salida en tu balance"
                      : "Suma una entrada a tu balance"}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: palette.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <X size={18} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            {tourActive ? (
              <TourGuideBanner
                badge={isEn ? "GUIDE · EXPENSE FORM" : "GUÍA · FORMULARIO DE GASTO"}
                title={isEn ? "What to enter in each field" : "Qué poner en cada campo"}
                accent="#F43F5E"
                fields={
                  isEn
                    ? [
                        { label: "Amount", detail: "Enter how much you spent in your currency." },
                        { label: "Description", detail: "A short label to recognize it (e.g. Groceries, Coffee)." },
                        { label: "Category", detail: "Groups spending for charts; custom categories appear first." },
                        { label: "Payment & Date", detail: "Pick cash/card and the date (includes Today & Yesterday shortcuts)." },
                      ]
                    : [
                        { label: "Monto", detail: "Escribe cuánto gastaste en tu moneda." },
                        { label: "Descripción", detail: "Un nombre corto para identificarlo (ej. Supermercado, Café)." },
                        { label: "Categoría", detail: "Agrupa el gasto para los gráficos; tus categorías propias salen primero." },
                        { label: "Método de pago y Fecha", detail: "Elige efectivo/tarjeta y la fecha (incluye accesos rápidos Hoy y Ayer)." },
                      ]
                }
                onPrev={triggerTourPrev}
                onNext={triggerTourNext}
                onClose={triggerTourFinish}
              />
            ) : null}
            <LinearGradient
              colors={
                isExpense
                  ? isDark
                    ? ["rgba(244, 63, 94, 0.16)", "rgba(244, 63, 94, 0.04)"]
                    : ["#FFF1F2", "#FFE4E6"]
                  : isDark
                    ? ["rgba(16, 185, 129, 0.16)", "rgba(16, 185, 129, 0.04)"]
                    : ["#ECFDF5", "#D1FAE5"]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.amountHero,
                {
                  borderColor: isExpense
                    ? isDark
                      ? "rgba(244, 63, 94, 0.32)"
                      : "rgba(244, 63, 94, 0.24)"
                    : isDark
                      ? "rgba(16, 185, 129, 0.34)"
                      : "rgba(16, 185, 129, 0.26)",
                },
              ]}
            >
              <Text style={[styles.amountHeroLabel, { color: accent }]}>
                {isEn ? "AMOUNT" : "MONTO"} · {editingItem?.currency || currency}
              </Text>
              <View style={styles.amountHeroRow}>
                <Text style={[styles.currencyPrefix, { color: accent, fontFamily: monoFontFamily }]}>
                  {getCurrencySymbol(editingItem?.currency || currency)}
                </Text>
                <TextInput
                  value={amountText}
                  onChangeText={(t) => setAmountText(formatLiveNumber(t))}
                  placeholder="0.00"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.amountInput,
                    { color: palette.text, fontFamily: monoFontFamily },
                  ]}
                />
              </View>
            </LinearGradient>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "DESCRIPTION" : "DESCRIPCIÓN"}
              </Text>
              <View
                style={[
                  styles.inputRow,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <AlignLeft size={16} color={palette.textMuted} />
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder={
                    isEn
                      ? isExpense
                        ? "e.g. Groceries, coffee..."
                        : "e.g. Biweekly paycheck..."
                      : isExpense
                        ? "Ej. Supermercado, café..."
                        : "Ej. Pago quincenal..."
                  }
                  placeholderTextColor={palette.textMuted}
                  style={[styles.textInput, { color: palette.text }]}
                />
              </View>
            </View>

            <SelectField
              label={
                isEn
                  ? isExpense
                    ? "CATEGORY"
                    : "INCOME SOURCE"
                  : isExpense
                    ? "CATEGORÍA"
                    : "FUENTE DE INGRESO"
              }
              value={categoryOrSource}
              onChange={setCategoryOrSource}
              options={optionNames.map((name) => ({
                value: name,
                label: translateCategoryLabel(name, language),
                color: getCategoryHex(name, categories),
              }))}
            />

            <SelectField
              label={isEn ? "PAYMENT METHOD" : "MÉTODO DE PAGO"}
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={paymentOptions}
            />

            <DatePickerField label={isEn ? "DATE" : "FECHA"} value={dateStr} onChange={setDateStr} />

            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.actions}>
              {editingItem && onDelete ? (
                <Pressable
                  onPress={handleDeletePress}
                  disabled={saving}
                  style={[styles.deleteBtn, { backgroundColor: palette.expenseSoft }]}
                >
                  <Trash2 size={18} color={palette.expense} />
                </Pressable>
              ) : null}

              <AppButton
                label={
                  editingItem
                    ? isEn
                      ? "Save changes"
                      : "Guardar cambios"
                    : isEn
                      ? isExpense
                        ? "Save expense"
                        : "Save income"
                      : isExpense
                        ? "Guardar gasto"
                        : "Guardar ingreso"
                }
                variant={isExpense ? "danger" : "income"}
                loading={saving}
                onPress={handleSubmit}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    width: "100%",
    maxHeight: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 24,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 999,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Manrope_500Medium",
    marginTop: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  form: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
    paddingBottom: 12,
  },
  group: {
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.8,
  },
  amountHero: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 6,
  },
  amountHeroLabel: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 1.1,
  },
  amountHeroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    width: "100%",
  },
  currencyPrefix: {
    fontSize: 28,
    fontFamily: "Manrope_800ExtraBold",
  },
  amountInput: {
    minWidth: 110,
    fontSize: 34,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    paddingVertical: 2,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Manrope_500Medium",
    paddingVertical: 10,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  errorBox: {
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  deleteBtn: {
    width: 52,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Manrope_700Bold",
  },
});
