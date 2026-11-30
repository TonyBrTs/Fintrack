import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Trash2, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { DatePickerField } from "@/components/fintrack/DatePickerField";
import { SelectField } from "@/components/fintrack/SelectField";
import { AppButton } from "@/components/fintrack/AppButton";
import {
  formatLiveNumber,
  getCurrencySymbol,
  getTodayLocal,
  parseCalendarDate,
  parseLiveNumber,
} from "@/lib/format";
import { getCategoryHex, monoFontFamily } from "@/constants/theme";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_SOURCES,
  PAYMENT_METHODS,
  type Category,
  type Expense,
  type Income,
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
  const { palette, currency } = useApp();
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

  const optionNames = React.useMemo(() => {
    const defaults = isExpense ? [...DEFAULT_EXPENSE_CATEGORIES] : [...DEFAULT_INCOME_SOURCES];
    const custom = categories.filter((c) => c.type === kind).map((c) => c.name);
    const merged = Array.from(new Set([...custom, ...defaults]));
    return merged;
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
      setErrorMsg("Ingresa un monto válido mayor a 0.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      setErrorMsg("Usa el formato de fecha AAAA-MM-DD.");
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
      title: isExpense ? "Eliminar gasto" : "Eliminar ingreso",
      message: "Esta acción no se puede deshacer.",
      confirmLabel: "Eliminar",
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
    ? isExpense
      ? "Editar gasto"
      : "Editar ingreso"
    : isExpense
      ? "Registrar gasto"
      : "Registrar ingreso";

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.backdrop, { backgroundColor: palette.overlay }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
        >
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
            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                MONTO ({editingItem?.currency || currency})
              </Text>
              <View
                style={[
                  styles.amountBox,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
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
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>DESCRIPCIÓN</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={isExpense ? "Ej. Supermercado, café..." : "Ej. Pago quincenal..."}
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
            </View>

            <SelectField
              label={isExpense ? "CATEGORÍA" : "FUENTE DE INGRESO"}
              value={categoryOrSource}
              onChange={setCategoryOrSource}
              options={optionNames.map((name) => ({
                value: name,
                label: name,
                color: getCategoryHex(name, categories),
              }))}
            />

            <SelectField
              label="MÉTODO DE PAGO"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHODS.map((pm) => ({ value: pm, label: pm }))}
            />

            <DatePickerField label="FECHA" value={dateStr} onChange={setDateStr} />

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
                label={editingItem ? "Guardar cambios" : "Guardar registro"}
                variant={isExpense ? "primary" : "income"}
                loading={saving}
                onPress={handleSubmit}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "90%",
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
  title: {
    fontSize: 18,
    fontFamily: "Manrope_800ExtraBold",
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  form: {
    paddingHorizontal: 20,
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
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 54,
    gap: 8,
  },
  currencyPrefix: {
    fontSize: 22,
    fontFamily: "Manrope_800ExtraBold",
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: 15,
    fontFamily: "Manrope_400Regular",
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
