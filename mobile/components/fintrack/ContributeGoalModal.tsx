import React, { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Target, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import {
  formatCurrency,
  formatLiveNumber,
  getCurrencySymbol,
  getTodayLocal,
  parseLiveNumber,
} from "@/lib/format";
import { monoFontFamily } from "@/constants/theme";
import { expenseService, goalService } from "@/services";
import { AppButton } from "@/components/fintrack/AppButton";
import type { Goal } from "@/types";

interface ContributeGoalModalProps {
  visible: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function ContributeGoalModal({
  visible,
  goal,
  onClose,
  onSuccess,
}: ContributeGoalModalProps) {
  const { palette, currency, language } = useApp();
  const isEn = language === "en";
  const insets = useSafeAreaInsets();
  const [amountText, setAmountText] = useState("");
  const [recordAsExpense, setRecordAsExpense] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setAmountText("");
    setRecordAsExpense(true);
    setErrorMsg(null);
  }, [visible, goal]);

  if (!goal) return null;

  const remaining = Math.max(0, goal.target_amount - goal.current_amount);

  const handleSubmit = async () => {
    setErrorMsg(null);
    const amount = parseLiveNumber(amountText);
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg(
        isEn ? "Enter a valid contribution amount." : "Ingresa un monto de aporte válido."
      );
      return;
    }

    setSaving(true);
    try {
      const updatedRes = await goalService.updateGoal(goal.id, {
        ...goal,
        current_amount: Number(goal.current_amount || 0) + amount,
      });

      if (!updatedRes.ok) {
        setErrorMsg(
          updatedRes.error ||
            (isEn ? "Could not record contribution." : "No se pudo registrar el aporte.")
        );
        return;
      }

      if (recordAsExpense) {
        await expenseService.createExpense({
          amount,
          currency,
          description: isEn ? `Goal contribution: ${goal.name}` : `Aporte a meta: ${goal.name}`,
          category: "Metas",
          date: getTodayLocal(),
          payment_method: "Transferencia",
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onSuccess();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
        <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={{ alignItems: "center", paddingTop: 10 }}>
            <View style={{ width: 38, height: 4, borderRadius: 999, backgroundColor: palette.border }} />
          </View>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={[styles.iconBox, { backgroundColor: palette.incomeSoft }]}>
                <Target size={18} color={palette.income} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.title, { color: palette.text }]}>
                  {isEn ? "Contribute to goal" : "Aportar a meta"}
                </Text>
                <Text style={[styles.subtitle, { color: palette.textMuted }]} numberOfLines={1}>
                  {goal.name} · {isEn ? "Remaining" : "Faltan"}{" "}
                  {formatCurrency(remaining, currency)}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <View style={styles.body}>
            <Text style={[styles.label, { color: palette.textMuted }]}>
              {isEn ? "CONTRIBUTION AMOUNT" : "MONTO DEL APORTE"}
            </Text>
            <View
              style={[
                styles.amountBox,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              <Text
                style={[
                  styles.currencyPrefix,
                  { color: palette.income, fontFamily: monoFontFamily },
                ]}
              >
                {getCurrencySymbol(currency)}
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
                autoFocus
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
                  {isEn ? "Record in expenses (Goals)" : "Registrar en gastos (Metas)"}
                </Text>
                <Text style={[styles.switchSub, { color: palette.textMuted }]}>
                  {isEn
                    ? "Deducts the contribution from your available balance"
                    : "Descuenta el aporte de tu balance disponible"}
                </Text>
              </View>
              <Switch
                value={recordAsExpense}
                onValueChange={setRecordAsExpense}
                trackColor={{ false: palette.border, true: palette.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <AppButton
              label={isEn ? "Confirm contribution" : "Confirmar aporte"}
              variant="income"
              loading={saving}
              onPress={handleSubmit}
              style={{ marginTop: 4 }}
            />
          </View>
        </View>
      </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end" },
  flex: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 28,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 17, fontFamily: "Manrope_800ExtraBold"},
  subtitle: { fontSize: 12, marginTop: 2 },
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 20, gap: 14 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.8 },
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 54,
    gap: 8,
  },
  currencyPrefix: { fontSize: 22, fontFamily: "Manrope_800ExtraBold"},
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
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
  saveBtn: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Manrope_700Bold"},
});
