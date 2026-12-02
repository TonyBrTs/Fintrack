import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { usePreventScreenCapture } from "expo-screen-capture";
import {
  ArrowLeft,
  Fingerprint,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { useVault } from "@/contexts/VaultContext";
import { VaultCardItem } from "@/components/fintrack/VaultCardItem";
import { AddVaultCardModal } from "@/components/fintrack/AddVaultCardModal";
import { AppButton } from "@/components/fintrack/AppButton";
import type { VaultCard } from "@/types";

export default function VaultScreen() {
  usePreventScreenCapture();
  const { palette, language, t } = useApp();
  const isEn = language === "en";
  const { toast } = useFeedback();
  const {
    canUseVault,
    isUnlocked,
    hasPin,
    isLoading,
    cards,
    biometricsAvailable,
    biometricsEnabled,
    setupPin,
    unlockVault,
    unlockWithBiometrics,
    toggleBiometrics,
    lockVault,
    addCard,
    updateCard,
    changePin,
    deleteCard,
    toggleFavorite,
    refreshCards,
  } = useVault();
  const router = useRouter();

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingCard, setEditingCard] = useState<VaultCard | null>(null);

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [oldPinInput, setOldPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  const [pinChangeError, setPinChangeError] = useState<string | null>(null);

  const handlePinSubmit = async () => {
    setErrorMsg(null);
    if (pin.length < 4) {
      setErrorMsg(
        isEn ? "PIN must be at least 4 digits." : "El PIN debe tener al menos 4 dígitos."
      );
      return;
    }

    if (!hasPin && pin !== confirmPin) {
      setErrorMsg(isEn ? "PINs do not match." : "Los PIN no coinciden.");
      return;
    }

    setSubmitting(true);
    try {
      const res = hasPin ? await unlockVault(pin) : await setupPin(pin);
      if (!res.ok) {
        setErrorMsg(res.error || (isEn ? "Incorrect PIN." : "PIN incorrecto."));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      } else {
        setPin("");
        setConfirmPin("");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBiometricUnlock = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await unlockWithBiometrics();
      if (!res.ok && res.error) {
        setErrorMsg(res.error);
      } else if (res.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshCards();
    setRefreshing(false);
  };

  const handleSaveCard = async (
    cardData: Omit<VaultCard, "id" | "last4">,
    editingId?: string
  ) => {
    return editingId ? updateCard(editingId, cardData) : addCard(cardData);
  };

  const handleChangePinSubmit = async () => {
    setPinChangeError(null);
    if (newPinInput.length < 4) {
      setPinChangeError(
        isEn ? "New PIN must be at least 4 digits." : "El nuevo PIN debe tener al menos 4 dígitos."
      );
      return;
    }
    if (newPinInput !== confirmNewPin) {
      setPinChangeError(isEn ? "New PINs do not match." : "Los nuevos PIN no coinciden.");
      return;
    }
    setChangingPin(true);
    try {
      const res = await changePin(oldPinInput, newPinInput);
      if (!res.ok) {
        setPinChangeError(
          res.error || (isEn ? "Could not change PIN." : "No se pudo cambiar el PIN.")
        );
      } else {
        setOldPinInput("");
        setNewPinInput("");
        setConfirmNewPin("");
        setPinModalVisible(false);
        toast(
          isEn
            ? "PIN updated and cards re-encrypted"
            : "PIN actualizado y tarjetas re-cifradas",
          "success"
        );
      }
    } finally {
      setChangingPin(false);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={[styles.header, { borderBottomColor: palette.hairline }]}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.iconBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          >
            <ArrowLeft size={20} color={palette.text} />
          </Pressable>
          <Text style={[styles.title, { color: palette.text }]}>{t("vault.title")}</Text>
          {isUnlocked ? (
            <View style={styles.headerRight}>
              <Pressable
                onPress={() => {
                  setPinChangeError(null);
                  setOldPinInput("");
                  setNewPinInput("");
                  setConfirmNewPin("");
                  setPinModalVisible(true);
                }}
                style={[styles.iconBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
              >
                <KeyRound size={17} color={palette.text} />
              </Pressable>
              <Pressable
                onPress={lockVault}
                style={[styles.iconBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
              >
                <Lock size={17} color={palette.text} />
              </Pressable>
              <AppButton
                label={t("vault.newCard")}
                variant="primary"
                size="sm"
                icon={<Plus size={16} color="#FFFFFF" strokeWidth={2.4} />}
                onPress={() => {
                  setEditingCard(null);
                  setAddModalVisible(true);
                }}
              />
            </View>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>

        {!canUseVault ? (
          <View style={styles.centerBox}>
            <ShieldCheck size={40} color={palette.textMuted} />
            <Text style={[styles.lockTitle, { color: palette.text }]}>
              {t("vault.restricted")}
            </Text>
            <Text style={[styles.lockSub, { color: palette.textMuted }]}>
              {t("vault.restrictedSub")}
            </Text>
          </View>
        ) : isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={palette.text} />
          </View>
        ) : !isUnlocked ? (
          <KeyboardAvoidingView style={styles.lockContainer} behavior="padding">
            <View
              style={[
                styles.lockCard,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
            >
              <View style={[styles.shieldCircle, { backgroundColor: palette.incomeSoft }]}>
                <ShieldCheck size={28} color={palette.income} />
              </View>
              <Text style={[styles.lockTitle, { color: palette.text }]}>
                {hasPin ? t("vault.unlockTitle") : t("vault.setupTitle")}
              </Text>
              <Text style={[styles.lockSub, { color: palette.textMuted }]}>
                {hasPin ? t("vault.unlockSub") : t("vault.setupSub")}
              </Text>

              <TextInput
                value={pin}
                onChangeText={(txt) => setPin(txt.replace(/\D/g, "").slice(0, 6))}
                placeholder={isEn ? "PIN (4-6 digits)" : "PIN (4-6 dígitos)"}
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                style={[
                  styles.pinInput,
                  pin.length > 0 && styles.pinInputFilled,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />

              {!hasPin ? (
                <TextInput
                  value={confirmPin}
                  onChangeText={(txt) => setConfirmPin(txt.replace(/\D/g, "").slice(0, 6))}
                  placeholder={isEn ? "Confirm PIN" : "Confirmar PIN"}
                  placeholderTextColor={palette.textMuted}
                  keyboardType="number-pad"
                  secureTextEntry
                  style={[
                    styles.pinInput,
                    confirmPin.length > 0 && styles.pinInputFilled,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                />
              ) : null}

              {errorMsg ? (
                <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                  <Text style={[styles.errorText, { color: palette.expense }]}>{errorMsg}</Text>
                </View>
              ) : null}

              <AppButton
                label={hasPin ? t("vault.unlockBtn") : t("vault.savePinBtn")}
                variant="primary"
                loading={submitting}
                onPress={handlePinSubmit}
                style={{ width: "100%" }}
              />

              {hasPin && biometricsAvailable && biometricsEnabled ? (
                <AppButton
                  label={t("vault.biometricBtn")}
                  variant="secondary"
                  disabled={submitting}
                  icon={<Fingerprint size={20} color={palette.income} />}
                  onPress={handleBiometricUnlock}
                  style={{ width: "100%" }}
                />
              ) : null}
            </View>
          </KeyboardAvoidingView>
        ) : (
          <FlatList
            data={cards}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={palette.text}
              />
            }
            ListHeaderComponent={
              biometricsAvailable ? (
                <View
                  style={[
                    styles.bioCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.bioLeft}>
                    <Fingerprint size={18} color={palette.income} />
                    <View style={styles.flex}>
                      <Text style={[styles.bioTitle, { color: palette.text }]}>
                        {isEn ? "Biometric unlock" : "Desbloqueo con huella"}
                      </Text>
                      <Text style={[styles.bioSub, { color: palette.textMuted }]}>
                        {isEn
                          ? "Use biometrics to unlock without entering your PIN"
                          : "Usa tu huella para entrar sin escribir el PIN"}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={biometricsEnabled}
                    onValueChange={toggleBiometrics}
                    trackColor={{ false: palette.border, true: palette.income }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                {isEn
                  ? 'No cards in your vault yet. Tap "New" to add one.'
                  : 'No tienes tarjetas en tu bóveda aún. Toca "Nueva" para agregar una.'}
              </Text>
            }
            renderItem={({ item }) => (
              <VaultCardItem
                card={item}
                onToggleFavorite={toggleFavorite}
                onEdit={(card) => {
                  setEditingCard(card);
                  setAddModalVisible(true);
                }}
                onDelete={deleteCard}
              />
            )}
          />
        )}

        <AddVaultCardModal
          visible={addModalVisible}
          editingCard={editingCard}
          onClose={() => {
            setAddModalVisible(false);
            setEditingCard(null);
          }}
          onSave={handleSaveCard}
        />

        <Modal
          visible={pinModalVisible}
          animationType="fade"
          transparent
          onRequestClose={() => setPinModalVisible(false)}
        >
          <KeyboardAvoidingView
            style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}
            behavior="padding"
          >
            <View
              style={[
                styles.lockCard,
                { backgroundColor: palette.card, borderColor: palette.border, width: "100%" },
              ]}
            >
              <View style={styles.pinModalHeader}>
                <Text style={[styles.lockTitle, { color: palette.text }]}>
                  {isEn ? "Change PIN" : "Cambiar PIN"}
                </Text>
                <Pressable onPress={() => setPinModalVisible(false)}>
                  <X size={20} color={palette.textMuted} />
                </Pressable>
              </View>
              <TextInput
                value={oldPinInput}
                onChangeText={(txt) => setOldPinInput(txt.replace(/\D/g, "").slice(0, 6))}
                placeholder={isEn ? "Current PIN" : "PIN actual"}
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                style={[
                  styles.pinInput,
                  oldPinInput.length > 0 && styles.pinInputFilled,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
              <TextInput
                value={newPinInput}
                onChangeText={(txt) => setNewPinInput(txt.replace(/\D/g, "").slice(0, 6))}
                placeholder={isEn ? "New PIN (4-6 digits)" : "Nuevo PIN (4-6 dígitos)"}
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                style={[
                  styles.pinInput,
                  newPinInput.length > 0 && styles.pinInputFilled,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
              <TextInput
                value={confirmNewPin}
                onChangeText={(txt) => setConfirmNewPin(txt.replace(/\D/g, "").slice(0, 6))}
                placeholder={isEn ? "Confirm new PIN" : "Confirmar nuevo PIN"}
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                style={[
                  styles.pinInput,
                  confirmNewPin.length > 0 && styles.pinInputFilled,
                  { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                ]}
              />
              {pinChangeError ? (
                <View style={[styles.errorBox, { backgroundColor: palette.expenseSoft }]}>
                  <Text style={[styles.errorText, { color: palette.expense }]}>
                    {pinChangeError}
                  </Text>
                </View>
              ) : null}
              <Pressable
                onPress={handleChangePinSubmit}
                disabled={changingPin}
                style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
              >
                {changingPin ? (
                  <ActivityIndicator color={palette.primaryText} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: palette.primaryText }]}>
                    {isEn ? "Update & re-encrypt" : "Actualizar y re-cifrar"}
                  </Text>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontFamily: "Manrope_700Bold", letterSpacing: -0.3 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  addBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  addBtnText: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 10,
  },
  lockContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  lockCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    gap: 14,
  },
  shieldCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
  lockTitle: { fontSize: 20, fontFamily: "Manrope_800ExtraBold", textAlign: "center" },
  lockSub: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  pinInput: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 50,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: "Manrope_500Medium",
    textAlign: "center",
    letterSpacing: 0,
  },
  pinInputFilled: {
    fontSize: 20,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 6,
  },
  errorBox: { width: "100%", borderRadius: 12, padding: 10 },
  errorText: { fontSize: 13, fontFamily: "Manrope_600SemiBold", textAlign: "center" },
  primaryBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 15, fontFamily: "Manrope_700Bold"},
  bioBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  bioBtnText: { fontSize: 14, fontFamily: "Manrope_700Bold"},
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  bioCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  bioLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  bioTitle: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  bioSub: { fontSize: 11, marginTop: 2 },
  emptyText: { textAlign: "center", marginTop: 40, fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  pinModalHeader: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
