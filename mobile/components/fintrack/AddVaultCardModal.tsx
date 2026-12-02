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
import { X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import { BANK_LIST } from "@/lib/bankThemes";
import { formatCardNumber } from "@/lib/vaultCrypto";
import { SelectField } from "@/components/fintrack/SelectField";
import { AppButton } from "@/components/fintrack/AppButton";
import type { BankId, CardType, VaultCard } from "@/types";

interface AddVaultCardModalProps {
  visible: boolean;
  editingCard?: VaultCard | null;
  onClose: () => void;
  onSave: (
    card: Omit<VaultCard, "id" | "last4">,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function AddVaultCardModal({
  visible,
  editingCard,
  onClose,
  onSave,
}: AddVaultCardModalProps) {
  const { palette, language } = useApp();
  const isEn = language === "en";
  const insets = useSafeAreaInsets();
  const [bank, setBank] = useState<BankId>("bac");
  const [cardType, setCardType] = useState<CardType>("debit");
  const [alias, setAlias] = useState("");
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiration, setExpiration] = useState("");
  const [cvv, setCvv] = useState("");
  const [iban, setIban] = useState("");
  const [sinpe, setSinpe] = useState("");
  const [cutOffDay, setCutOffDay] = useState("");
  const [paymentDueDay, setPaymentDueDay] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [notes, setNotes] = useState("");
  const [currency, setCurrency] = useState<"CRC" | "USD">("CRC");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingCard) {
      setBank(editingCard.bank || "bac");
      setCardType(editingCard.card_type || "debit");
      setAlias(editingCard.alias || "");
      setCardholder(editingCard.cardholder_name || "");
      setCardNumber(formatCardNumber(editingCard.card_number || ""));
      setExpiration(editingCard.expiration_date || "");
      setCvv(editingCard.cvv || "");
      setIban(editingCard.iban || editingCard.clabe || "");
      setSinpe(editingCard.sinpe_movil || editingCard.account_number || "");
      setCutOffDay(editingCard.cut_off_day ? String(editingCard.cut_off_day) : "");
      setPaymentDueDay(editingCard.payment_due_day ? String(editingCard.payment_due_day) : "");
      setCreditLimit(editingCard.credit_limit ? String(editingCard.credit_limit) : "");
      setNotes(editingCard.notes || "");
      setCurrency(editingCard.currency === "USD" ? "USD" : "CRC");
    } else {
      setBank("bac");
      setCardType("debit");
      setAlias("");
      setCardholder("");
      setCardNumber("");
      setExpiration("");
      setCvv("");
      setIban("");
      setSinpe("");
      setCutOffDay("");
      setPaymentDueDay("");
      setCreditLimit("");
      setNotes("");
      setCurrency("CRC");
    }
  }, [visible, editingCard]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!alias.trim()) {
      setErrorMsg(
        isEn
          ? "Enter an alias to identify the card."
          : "Ingresa un alias para identificar la tarjeta."
      );
      return;
    }

    const theme = BANK_LIST.find((b) => b.id === bank) ?? BANK_LIST[0];
    setSaving(true);
    try {
      const parsedCutOff = cutOffDay.trim() ? parseInt(cutOffDay, 10) : null;
      const parsedDue = paymentDueDay.trim() ? parseInt(paymentDueDay, 10) : null;
      const parsedLimit = creditLimit.trim() ? parseFloat(creditLimit.replace(/,/g, "")) : null;

      const res = await onSave(
        {
          bank,
          bank_name: theme.name,
          card_type: cardType,
          card_network: theme.defaultNetwork,
          alias: alias.trim(),
          cardholder_name: cardholder.trim(),
          card_number: cardNumber.replace(/\D/g, ""),
          expiration_date: expiration.trim(),
          cvv: cvv.replace(/\D/g, ""),
          iban: iban.trim(),
          sinpe_movil: sinpe.trim(),
          cut_off_day: parsedCutOff && !isNaN(parsedCutOff) ? parsedCutOff : null,
          payment_due_day: parsedDue && !isNaN(parsedDue) ? parsedDue : null,
          credit_limit: parsedLimit && !isNaN(parsedLimit) ? parsedLimit : null,
          notes: notes.trim(),
          currency,
        },
        editingCard?.id
      );
      if (!res.ok) {
        setErrorMsg(res.error || "No se pudo guardar la tarjeta.");
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onClose();
      }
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
            <Text style={[styles.title, { color: palette.text }]}>
              {editingCard
                ? isEn
                  ? "Edit card"
                  : "Editar tarjeta"
                : isEn
                  ? "New Vault card"
                  : "Nueva tarjeta en Bóveda"}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <SelectField
              label={isEn ? "BANK" : "BANCO"}
              value={bank}
              onChange={(v) => setBank(v as BankId)}
              options={BANK_LIST.map((b) => ({
                value: b.id,
                label: b.name,
                color: b.gradient[0],
              }))}
            />

            <View style={styles.rowTwo}>
              <View style={styles.flex}>
                <SelectField
                  label={isEn ? "TYPE" : "TIPO"}
                  value={cardType}
                  onChange={(v) => setCardType(v as CardType)}
                  options={[
                    { value: "debit", label: isEn ? "Debit" : "Débito" },
                    { value: "credit", label: isEn ? "Credit" : "Crédito" },
                    { value: "account", label: isEn ? "Account" : "Cuenta" },
                  ]}
                />
              </View>
              <View style={styles.flex}>
                <SelectField
                  label={isEn ? "CURRENCY" : "MONEDA"}
                  value={currency}
                  onChange={(v) => setCurrency(v as "CRC" | "USD")}
                  options={[
                    { value: "CRC", label: "₡ CRC" },
                    { value: "USD", label: "$ USD" },
                  ]}
                />
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>ALIAS</Text>
              <TextInput
                value={alias}
                onChangeText={setAlias}
                placeholder={
                  isEn ? "e.g. Payroll Card, Cashback Visa..." : "Ej. BAC Nómina, Visa Cashback..."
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
                {isEn ? "CARDHOLDER" : "TITULAR"}
              </Text>
              <TextInput
                value={cardholder}
                onChangeText={setCardholder}
                placeholder={isEn ? "Name on card" : "Nombre en la tarjeta"}
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "CARD NUMBER" : "NÚMERO DE TARJETA"}
              </Text>
              <TextInput
                value={cardNumber}
                onChangeText={(txt) => setCardNumber(formatCardNumber(txt))}
                placeholder="0000 0000 0000 0000"
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                autoCorrect={false}
                autoComplete="off"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            <View style={styles.rowTwo}>
              <View style={[styles.group, styles.flex]}>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  {isEn ? "EXPIRATION" : "VENCIMIENTO"}
                </Text>
                <TextInput
                  value={expiration}
                  onChangeText={setExpiration}
                  placeholder={isEn ? "MM/YY" : "MM/AA"}
                  placeholderTextColor={palette.textMuted}
                  maxLength={5}
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>
              <View style={[styles.group, styles.flex]}>
                <Text style={[styles.label, { color: palette.textMuted }]}>CVV</Text>
                <TextInput
                  value={cvv}
                  onChangeText={setCvv}
                  placeholder="123"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                  style={[
                    styles.input,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "IBAN ACCOUNT (OPTIONAL)" : "CUENTA IBAN (OPCIONAL)"}
              </Text>
              <TextInput
                value={iban}
                onChangeText={setIban}
                placeholder="CR00 0000 0000 0000 0000 00"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="characters"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "SINPE MÓVIL / ACCOUNT (OPTIONAL)" : "SINPE MÓVIL / CUENTA (OPCIONAL)"}
              </Text>
              <TextInput
                value={sinpe}
                onChangeText={setSinpe}
                placeholder="8888-8888"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            {cardType === "credit" ? (
              <>
                <View style={styles.rowTwo}>
                  <View style={[styles.group, styles.flex]}>
                    <Text style={[styles.label, { color: palette.textMuted }]}>
                      {isEn ? "CUTOFF DAY" : "DÍA CORTE"}
                    </Text>
                    <TextInput
                      value={cutOffDay}
                      onChangeText={(txt) => setCutOffDay(txt.replace(/\D/g, "").slice(0, 2))}
                      placeholder="15"
                      placeholderTextColor={palette.textMuted}
                      keyboardType="number-pad"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                  <View style={[styles.group, styles.flex]}>
                    <Text style={[styles.label, { color: palette.textMuted }]}>
                      {isEn ? "DUE DAY" : "DÍA PAGO"}
                    </Text>
                    <TextInput
                      value={paymentDueDay}
                      onChangeText={(txt) => setPaymentDueDay(txt.replace(/\D/g, "").slice(0, 2))}
                      placeholder="28"
                      placeholderTextColor={palette.textMuted}
                      keyboardType="number-pad"
                      style={[
                        styles.input,
                        { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.group}>
                  <Text style={[styles.label, { color: palette.textMuted }]}>
                    {isEn ? "CREDIT LIMIT" : "LÍMITE DE CRÉDITO"}
                  </Text>
                  <TextInput
                    value={creditLimit}
                    onChangeText={setCreditLimit}
                    placeholder={isEn ? "e.g. 1500000" : "Ej. 1500000"}
                    placeholderTextColor={palette.textMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
              </>
            ) : null}

            <View style={styles.group}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "ENCRYPTED NOTES (OPTIONAL)" : "NOTAS CIFRADAS (OPCIONAL)"}
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={
                  isEn ? "e.g. ATM PIN, perks..." : "Ej. PIN de cajero, beneficios..."
                }
                placeholderTextColor={palette.textMuted}
                autoCorrect={false}
                autoComplete="off"
                style={[
                  styles.input,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
            </View>

            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <AppButton
              label={
                editingCard
                  ? isEn
                    ? "Save changes"
                    : "Guardar cambios"
                  : isEn
                    ? "Save card"
                    : "Guardar tarjeta"
              }
              variant="primary"
              loading={saving}
              onPress={handleSubmit}
              style={{ marginTop: 4 }}
            />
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
  form: { paddingHorizontal: 20, gap: 14, paddingBottom: 16 },
  group: { gap: 6 },
  rowTwo: { flexDirection: "row", gap: 10 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 15,
    fontFamily: "Manrope_400Regular",
  },
  chipRow: { gap: 8 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  smallChip: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { fontSize: 12, fontFamily: "Manrope_700Bold"},
  errorBox: { borderRadius: 12, padding: 12 },
  errorText: { fontSize: 13, fontFamily: "Manrope_600SemiBold"},
  saveBtn: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveText: { fontSize: 15, fontFamily: "Manrope_700Bold"},
});
