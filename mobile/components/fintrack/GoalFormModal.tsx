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
  parseCalendarDate,
  parseLiveNumber,
} from "@/lib/format";
import { monoFontFamily } from "@/constants/theme";
import type { Goal } from "@/types";

const GOAL_CATEGORIES = [
  "Fondo de Emergencia",
  "Viaje",
  "Vivienda",
  "Vehículo",
  "Educación",
  "Inversión",
  "Tecnología",
  "Otro",
];

const GOAL_CAT_EN: Record<string, string> = {
  "Fondo de Emergencia": "Emergency Fund",
  "Viaje": "Travel",
  "Vivienda": "Housing",
  "Vehículo": "Vehicle",
  "Educación": "Education",
  "Inversión": "Investment",
  "Tecnología": "Technology",
  "Otro": "Other",
};

function defaultDeadline(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toISODate(input?: string | Date): string {
  if (!input) return defaultDeadline();
  const d = parseCalendarDate(input);
  if (isNaN(d.getTime())) return defaultDeadline();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

interface GoalFormModalProps {
  visible: boolean;
  editingGoal: Goal | null;
  onClose: () => void;
  onSave: (
    data: Omit<Goal, "id">,
    editingId?: string
  ) => Promise<{ error?: string }>;
  onDelete?: (id: string) => Promise<{ error?: string }>;
}

export function GoalFormModal({
  visible,
  editingGoal,
  onClose,
  onSave,
  onDelete,
}: GoalFormModalProps) {
  const { palette, currency, language, t } = useApp();
  const isEn = language === "en";
  const insets = useSafeAreaInsets();
  const { confirm } = useFeedback();
  const [name, setName] = useState("");
  const [targetText, setTargetText] = useState("");
  const [currentText, setCurrentText] = useState("");
  const [category, setCategory] = useState(GOAL_CATEGORIES[0]);
  const [deadline, setDeadline] = useState(defaultDeadline());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tourActive, setTourActive] = useState(false);

  useEffect(() => {
    return subscribeTourStep((step) => {
      setTourActive(step === "goal-form");
    });
  }, []);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetText(formatLiveNumber(String(editingGoal.target_amount ?? "")));
      setCurrentText(formatLiveNumber(String(editingGoal.current_amount ?? 0)));
      setCategory(editingGoal.category || GOAL_CATEGORIES[0]);
      setDeadline(toISODate(editingGoal.deadline));
    } else {
      setName("");
      setTargetText("");
      setCurrentText("0");
      setCategory(GOAL_CATEGORIES[0]);
      setDeadline(defaultDeadline());
    }
  }, [visible, editingGoal]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    const targetAmount = parseLiveNumber(targetText);
    const currentAmount = currentText.trim() ? parseLiveNumber(currentText) : 0;

    if (!name.trim()) {
      setErrorMsg(isEn ? "Enter a name for the goal." : "Ingresa un nombre para la meta.");
      return;
    }
    if (isNaN(targetAmount) || targetAmount <= 0) {
      setErrorMsg(
        isEn ? "Target amount must be greater than 0." : "El monto objetivo debe ser mayor a 0."
      );
      return;
    }
    if (isNaN(currentAmount) || currentAmount < 0) {
      setErrorMsg(
        isEn
          ? "Current saved amount cannot be negative."
          : "El monto ahorrado actual no puede ser negativo."
      );
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline.trim())) {
      setErrorMsg(
        isEn ? "Use the YYYY-MM-DD date format." : "Usa el formato de fecha AAAA-MM-DD."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(
        {
          name: name.trim(),
          target_amount: targetAmount,
          current_amount: currentAmount,
          category,
          deadline: deadline.trim(),
        },
        editingGoal?.id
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
    if (!editingGoal || !onDelete) return;
    confirm({
      title: isEn ? "Delete goal" : "Eliminar meta",
      message: isEn
        ? `Are you sure you want to delete "${editingGoal.name}"?`
        : `¿Seguro que deseas eliminar "${editingGoal.name}"?`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await onDelete(editingGoal.id);
          if (res.error) setErrorMsg(res.error);
          else onClose();
        } finally {
          setSaving(false);
        }
      },
    });
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: palette.border }} />
          </View>
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>
              {editingGoal
                ? isEn
                  ? "Edit goal"
                  : "Editar meta"
                : isEn
                  ? "New savings goal"
                  : "Nueva meta de ahorro"}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            {tourActive ? (
              <TourGuideBanner
                badge={isEn ? "GUIDE · SAVINGS GOAL" : "GUÍA · META DE AHORRO"}
                title={isEn ? "How to set your target" : "Cómo definir tu objetivo"}
                accent="#F59E0B"
                fields={
                  isEn
                    ? [
                        { label: "Name", detail: "e.g. Emergency fund, Trip or New laptop." },
                        { label: "Target & Saved", detail: "How much you want to reach and how much you already saved." },
                        { label: "Deadline", detail: "When you'd like to reach it to track your pace." },
                        { label: "Contributions", detail: "You can add partial contributions anytime from the goal card." },
                      ]
                    : [
                        { label: "Nombre", detail: "Ej. Fondo de emergencia, Viaje o Laptop nueva." },
                        { label: "Objetivo y Ahorrado", detail: "Cuánto quieres reunir en total y cuánto llevas ya guardado." },
                        { label: "Fecha límite", detail: "Cuándo te gustaría alcanzar la meta para medir tu ritmo." },
                        { label: "Aportes", detail: "Luego podrás sumar aportes parciales desde la tarjeta de la meta." },
                      ]
                }
                onPrev={triggerTourPrev}
                onNext={triggerTourNext}
                onClose={triggerTourFinish}
              />
            ) : null}
            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "GOAL NAME" : "NOMBRE DE LA META"}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  isEn ? "e.g. Emergency fund, Laptop..." : "Ej. Fondo de emergencia, Laptop..."
                }
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            <View style={styles.rowTwo}>
              <View style={[styles.group, styles.flex]}>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  {isEn ? "TARGET" : "OBJETIVO"} ({getCurrencySymbol(currency)})
                </Text>
                <TextInput
                  value={targetText}
                  onChangeText={(txt) => setTargetText(formatLiveNumber(txt))}
                  placeholder="0.00"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.border,
                      color: palette.text,
                      fontFamily: monoFontFamily,
                    },
                  ]}
                />
              </View>
              <View style={[styles.group, styles.flex]}>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  {isEn ? "SAVED" : "AHORRADO"} ({getCurrencySymbol(currency)})
                </Text>
                <TextInput
                  value={currentText}
                  onChangeText={(txt) => setCurrentText(formatLiveNumber(txt))}
                  placeholder="0.00"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.input,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.border,
                      color: palette.text,
                      fontFamily: monoFontFamily,
                    },
                  ]}
                />
              </View>
            </View>

            <SelectField
              label={isEn ? "CATEGORY" : "CATEGORÍA"}
              value={category}
              onChange={setCategory}
              options={GOAL_CATEGORIES.map((cat) => ({
                value: cat,
                label: isEn ? GOAL_CAT_EN[cat] ?? cat : cat,
              }))}
            />

            <DatePickerField
              label={isEn ? "DEADLINE" : "FECHA LÍMITE"}
              value={deadline}
              onChange={setDeadline}
            />

            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.actions}>
              {editingGoal && onDelete ? (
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
                  editingGoal
                    ? isEn
                      ? "Save changes"
                      : "Guardar cambios"
                    : isEn
                      ? "Create goal"
                      : "Crear meta"
                }
                variant="primary"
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
  form: { paddingHorizontal: 20, gap: 14, paddingBottom: 12 },
  rowTwo: { flexDirection: "row", gap: 10 },
  group: { gap: 6 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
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
  errorBox: { borderRadius: 12, padding: 12 },
  errorText: { fontSize: 13, fontFamily: "Manrope_600SemiBold"},
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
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
  saveText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Manrope_700Bold"},
});
