import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Trash2, X } from "lucide-react-native";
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
import { CATEGORY_HEX, getCategoryHex } from "@/constants/theme";
import { paymentMethodService } from "@/services";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_SOURCES,
  PAYMENT_METHODS,
  formatPaymentMethodLabel,
  type BiweeklyType,
  type Category,
  type PaymentMethodRecord,
  type RecurringExpense,
  type RecurringFrequency,
  type RecurringIncome,
} from "@/types";

export interface RecurringFormValues {
  description: string;
  amount: number;
  currency: string;
  categoryOrSource: string;
  payment_method: string;
  frequency: RecurringFrequency;
  biweekly_type?: BiweeklyType;
  billing_day?: number;
  start_date: string;
  is_active: boolean;
  auto_register: boolean;
}

interface RecurringFormModalProps {
  visible: boolean;
  kind: "expense" | "income";
  editingItem: RecurringExpense | RecurringIncome | null;
  categories: Category[];
  onClose: () => void;
  onSave: (values: RecurringFormValues, editingId?: string) => Promise<{ error?: string }>;
  onDelete?: (id: string) => Promise<{ error?: string }>;
}

function toISODate(input?: string | Date): string {
  if (!input) return getTodayLocal();
  const d = parseCalendarDate(input);
  if (isNaN(d.getTime())) return getTodayLocal();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function RecurringFormModal({
  visible,
  kind,
  editingItem,
  categories,
  onClose,
  onSave,
  onDelete,
}: RecurringFormModalProps) {
  const { palette, currency, language, t } = useApp();
  const isEn = language === "en";
  const frequencies: Array<{ key: RecurringFrequency; label: string }> = [
    { key: "monthly", label: isEn ? "Monthly" : "Mensual" },
    { key: "biweekly", label: isEn ? "Biweekly" : "Quincenal" },
    { key: "weekly", label: isEn ? "Weekly" : "Semanal" },
    { key: "yearly", label: isEn ? "Yearly" : "Anual" },
  ];
  const insets = useSafeAreaInsets();
  const { confirm } = useFeedback();
  const isExpense = kind === "expense";
  const accent = isExpense ? palette.expense : palette.income;

  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  const [categoryOrSource, setCategoryOrSource] = useState(isExpense ? "Servicios" : "Salario");
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [biweeklyType, setBiweeklyType] = useState<BiweeklyType>("15_and_last_day");
  const [billingDay, setBillingDay] = useState("15");
  const [startDate, setStartDate] = useState(getTodayLocal());
  const [isActive, setIsActive] = useState(true);
  const [autoRegister, setAutoRegister] = useState(true);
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

  const paymentOptions = useMemo(() => {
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
      setTourActive(isExpense && step === "expense-fixed-form");
    });
  }, [isExpense]);

  const optionNames = useMemo(() => {
    const defaults = isExpense ? [...DEFAULT_EXPENSE_CATEGORIES] : [...DEFAULT_INCOME_SOURCES];
    const custom = categories.filter((c) => c.type === kind).map((c) => c.name);
    return Array.from(new Set([...custom, ...defaults]));
  }, [categories, isExpense, kind]);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingItem) {
      setDescription(editingItem.description ?? "");
      setAmountText(formatLiveNumber(String(editingItem.amount ?? "")));
      const cat = isExpense
        ? (editingItem as RecurringExpense).category
        : (editingItem as RecurringIncome).source;
      setCategoryOrSource(cat || optionNames[0]);
      setPaymentMethod(editingItem.payment_method || PAYMENT_METHODS[0]);
      setFrequency(editingItem.frequency || "monthly");
      setBiweeklyType(editingItem.biweekly_type || "15_and_last_day");
      setBillingDay(String(editingItem.billing_day ?? 15));
      setStartDate(toISODate(editingItem.start_date));
      setIsActive(editingItem.is_active ?? true);
      setAutoRegister(editingItem.auto_register ?? true);
    } else {
      setDescription("");
      setAmountText("");
      setCategoryOrSource(optionNames[0] || (isExpense ? "Servicios" : "Salario"));
      setPaymentMethod(PAYMENT_METHODS[0]);
      setFrequency("monthly");
      setBiweeklyType("15_and_last_day");
      setBillingDay(String(new Date().getDate()));
      setStartDate(getTodayLocal());
      setIsActive(true);
      setAutoRegister(true);
    }
  }, [visible, editingItem, isExpense, optionNames]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    const amount = parseLiveNumber(amountText);
    if (!description.trim()) {
      setErrorMsg(
        isEn
          ? "Enter a description (e.g. Rent, Netflix, Salary)."
          : "Ingresa una descripción (ej. Alquiler, Netflix, Salario)."
      );
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg(
        isEn ? "Enter a valid amount greater than 0." : "Ingresa un monto válido mayor a 0."
      );
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
      setErrorMsg(
        isEn ? "Use the YYYY-MM-DD date format." : "Usa el formato de fecha AAAA-MM-DD."
      );
      return;
    }

    const dayNum = Math.min(31, Math.max(1, parseInt(billingDay, 10) || 15));

    setSaving(true);
    try {
      const res = await onSave(
        {
          description: description.trim(),
          amount,
          currency: editingItem?.currency || currency,
          categoryOrSource,
          payment_method: paymentMethod,
          frequency,
          biweekly_type: frequency === "biweekly" ? biweeklyType : undefined,
          billing_day: frequency === "monthly" ? dayNum : undefined,
          start_date: startDate.trim(),
          is_active: isActive,
          auto_register: autoRegister,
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
          ? "Delete recurring expense"
          : "Delete recurring income"
        : isExpense
          ? "Eliminar gasto fijo"
          : "Eliminar ingreso fijo",
      message: isEn
        ? `Delete "${editingItem.description}" from your recurring items?`
        : `¿Eliminar "${editingItem.description}" de tus recurrentes?`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await onDelete(editingItem.id);
          if (res.error) setErrorMsg(res.error);
          else onClose();
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const title = editingItem
    ? isEn
      ? isExpense
        ? "Edit fixed expense"
        : "Edit fixed income"
      : isExpense
        ? "Editar gasto fijo"
        : "Editar ingreso fijo"
    : isEn
      ? isExpense
        ? "New fixed expense"
        : "New fixed income"
      : isExpense
        ? "Nuevo gasto fijo"
        : "Nuevo ingreso fijo";

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: palette.border }} />
          </View>
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            {tourActive ? (
              <TourGuideBanner
                badge={isEn ? "GUIDE · AUTOMATIC FIXED EXPENSE" : "GUÍA · GASTO FIJO AUTOMÁTICO"}
                title={isEn ? "How to schedule a fixed payment" : "Cómo programar un pago fijo"}
                accent="#8B5CF6"
                fields={
                  isEn
                    ? [
                        { label: "Description & Amount", detail: "e.g. Rent, Internet or Netflix with its regular amount." },
                        { label: "Frequency", detail: "Weekly, biweekly (15th & month-end or every 15 days), monthly or yearly." },
                        { label: "Day & Start date", detail: "Choose which day it bills and when it starts running." },
                        { label: "Auto-register", detail: "When enabled, FinTrack records the expense automatically on its due date." },
                      ]
                    : [
                        { label: "Descripción y Monto", detail: "Ej. Alquiler, Internet o Netflix con su monto habitual." },
                        { label: "Frecuencia", detail: "Semanal, quincenal (días 15 y fin de mes o cada 15 días), mensual o anual." },
                        { label: "Día y Fecha de inicio", detail: "Indica qué día se cobra y desde cuándo empieza a correr." },
                        { label: "Auto-registrar", detail: "Si está activo, FinTrack genera el gasto automáticamente sin que lo anotes." },
                      ]
                }
                onPrev={triggerTourPrev}
                onNext={triggerTourNext}
                onClose={triggerTourFinish}
              />
            ) : null}
            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "DESCRIPTION" : "DESCRIPCIÓN"}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={
                  isEn
                    ? isExpense
                      ? "e.g. Rent, Internet, Gym..."
                      : "e.g. Biweekly salary..."
                    : isExpense
                      ? "Ej. Alquiler, Internet, Gimnasio..."
                      : "Ej. Salario quincenal..."
                }
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "AMOUNT" : "MONTO"} ({editingItem?.currency || currency})
              </Text>
              <View
                style={[
                  styles.amountBox,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.currencyPrefix, { color: accent }]}>
                  {getCurrencySymbol(editingItem?.currency || currency)}
                </Text>
                <TextInput
                  value={amountText}
                  onChangeText={(txt) => setAmountText(formatLiveNumber(txt))}
                  placeholder="0.00"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="decimal-pad"
                  style={[styles.amountInput, { color: palette.text }]}
                />
              </View>
            </View>

            <SelectField
              label={isEn ? "FREQUENCY" : "FRECUENCIA"}
              value={frequency}
              onChange={(v) => setFrequency(v as RecurringFrequency)}
              options={frequencies.map((f) => ({ value: f.key, label: f.label }))}
            />

            {frequency === "monthly" ? (
              <View style={styles.group}>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  {isEn ? "DAY OF MONTH (1–31)" : "DÍA DEL MES (1–31)"}
                </Text>
                <TextInput
                  value={billingDay}
                  onChangeText={(txt) => setBillingDay(txt.replace(/\D/g, "").slice(0, 2))}
                  placeholder="15"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>
            ) : null}

            {frequency === "biweekly" ? (
              <SelectField
                label={isEn ? "BIWEEKLY SCHEDULE" : "TIPO DE QUINCENA"}
                value={biweeklyType}
                onChange={(v) => setBiweeklyType(v as BiweeklyType)}
                options={[
                  {
                    value: "15_and_last_day",
                    label: isEn ? "15th & month-end" : "15 y fin de mes",
                  },
                  {
                    value: "every_15_days",
                    label: isEn ? "Every 15 days" : "Cada 15 días",
                  },
                ]}
              />
            ) : null}

            <SelectField
              label={
                isEn
                  ? isExpense
                    ? "CATEGORY"
                    : "SOURCE"
                  : isExpense
                    ? "CATEGORÍA"
                    : "FUENTE"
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

            <DatePickerField
              label={isEn ? "START DATE" : "FECHA DE INICIO"}
              value={startDate}
              onChange={setStartDate}
            />

            <View
              style={[
                styles.switchRow,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <View style={styles.flex}>
                <Text style={[styles.switchTitle, { color: palette.text }]}>
                  {isEn ? "Active" : "Activo"}
                </Text>
                <Text style={[styles.switchSub, { color: palette.textMuted }]}>
                  {isEn
                    ? "Turn off to temporarily pause this recurring item"
                    : "Desactívalo para pausar temporalmente este cobro/ingreso"}
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: palette.border, true: palette.income }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View
              style={[
                styles.switchRow,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <View style={styles.flex}>
                <Text style={[styles.switchTitle, { color: palette.text }]}>
                  {isEn ? "Auto-register" : "Registro automático"}
                </Text>
                <Text style={[styles.switchSub, { color: palette.textMuted }]}>
                  {isEn
                    ? "Automatically records when the due date arrives"
                    : "Se registra automáticamente al llegar la fecha de vencimiento"}
                </Text>
              </View>
              <Switch
                value={autoRegister}
                onValueChange={setAutoRegister}
                trackColor={{ false: palette.border, true: palette.income }}
                thumbColor="#FFFFFF"
              />
            </View>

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
                      ? "Create recurring"
                      : "Crear recurrente"
                }
                variant={isExpense ? "primary" : "income"}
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
  backdrop: { flex: 1, justifyContent: "flex-end" },
  flex: { flex: 1 },
  sheet: {
    maxHeight: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
  },
  title: { fontSize: 18, fontFamily: "Manrope_800ExtraBold"},
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  form: { paddingHorizontal: 20, gap: 14, paddingBottom: 14 },
  group: { gap: 6 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 52,
    gap: 8,
  },
  currencyPrefix: { fontSize: 22, fontFamily: "Manrope_800ExtraBold"},
  amountInput: { flex: 1, fontSize: 22, fontFamily: "Manrope_800ExtraBold", fontVariant: ["tabular-nums"] },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 15,
    fontFamily: "Manrope_400Regular",
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { fontSize: 12, fontFamily: "Manrope_700Bold"},
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  switchTitle: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  switchSub: { fontSize: 11, marginTop: 2 },
  errorBox: { borderRadius: 12, padding: 12 },
  errorText: { fontSize: 13, fontFamily: "Manrope_600SemiBold"},
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  deleteBtn: {
    width: 52,
    minHeight: 50,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { fontSize: 15, fontFamily: "Manrope_700Bold"},
});
