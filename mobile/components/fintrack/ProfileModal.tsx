import React, { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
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
import { Check, KeyRound, LogOut, Shield, User as UserIcon, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import { UserAvatar } from "@/components/fintrack/UserAvatar";
import { formatDateDDMMYYYY } from "@/lib/format";

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const { palette, language, t } = useApp();
  const isEn = language === "en";
  const { user, updateProfileName, updatePassword, signOutAllDevices } = useAuth();
  const { confirm, toast } = useFeedback();
  const insets = useSafeAreaInsets();

  const currentName = (user?.user_metadata?.full_name as string | undefined) || "";
  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const primaryProvider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const isGoogleOnly =
    primaryProvider === "google" && !providers.includes("email");

  const [fullName, setFullName] = useState(currentName);
  const [savingName, setSavingName] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (visible) {
      setFullName((user?.user_metadata?.full_name as string | undefined) || "");
      setShowPasswordForm(false);
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [visible, user?.user_metadata?.full_name]);

  const handleSaveName = async () => {
    const trimmed = fullName.trim();
    if (!trimmed) {
      toast(isEn ? "Enter your name to save." : "Escribe tu nombre para guardarlo.", "error");
      return;
    }
    setSavingName(true);
    try {
      const res = await updateProfileName(trimmed);
      if (res.error) {
        toast(res.error, "error");
        return;
      }
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      toast(isEn ? "Name updated" : "Nombre actualizado", "success");
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePassword = async () => {
    if (newPassword.length < 8) {
      toast(
        isEn
          ? "Password must be at least 8 characters."
          : "La contraseña debe tener al menos 8 caracteres.",
        "error"
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast(isEn ? "Passwords do not match." : "Las contraseñas no coinciden.", "error");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.error) {
        toast(res.error, "error");
        return;
      }
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      toast(isEn ? "Password updated" : "Contraseña actualizada", "success");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleGlobalSignOut = () => {
    confirm({
      title: isEn ? "Global sign out" : "Cerrar sesión global",
      message: isEn
        ? "You will be signed out on this phone and any other device or browser where you are signed in."
        : "Se cerrará tu sesión en este teléfono y en cualquier otro dispositivo o navegador donde esté abierta.",
      confirmLabel: isEn ? "Sign out all" : "Cerrar en todos",
      destructive: true,
      onConfirm: async () => {
        const res = await signOutAllDevices();
        if (res.error) {
          toast(res.error, "error");
        } else {
          onClose();
        }
      },
    });
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: palette.card,
            borderColor: palette.border,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
          },
        ]}
      >
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
        </View>

        <View style={[styles.header, { borderBottomColor: palette.hairline }]}>
          <Text style={[styles.title, { color: palette.text }]}>{t("profile.title")}</Text>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
          >
            <X size={18} color={palette.textMuted} />
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Identity Summary */}
          <View style={[styles.identityCard, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <UserAvatar user={user} size={56} />
            <View style={styles.identityMeta}>
              <Text style={[styles.identityName, { color: palette.text }]} numberOfLines={1}>
                {currentName || user?.email || (isEn ? "User" : "Usuario")}
              </Text>
              <Text style={[styles.identityEmail, { color: palette.textMuted }]} numberOfLines={1}>
                {user?.email}
              </Text>
              <View style={styles.badgesRow}>
                <View style={[styles.badge, { backgroundColor: palette.primarySoft }]}>
                  <Shield size={11} color={palette.accentBar} />
                  <Text style={[styles.badgeText, { color: palette.accentBar }]}>
                    {isGoogleOnly ? t("profile.googleBadge") : t("profile.emailBadge")}
                  </Text>
                </View>
                {user?.created_at ? (
                  <Text style={[styles.sinceText, { color: palette.textMuted }]}>
                    {t("profile.since")} {formatDateDDMMYYYY(user.created_at)}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          {/* Edit Display Name */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textMuted }]}>{t("profile.nameLabel")}</Text>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              {t("profile.nameHint")}
            </Text>
            <View style={styles.inputRow}>
              <View style={[styles.inputIconWrap, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
                <UserIcon size={16} color={palette.textMuted} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder={t("profile.namePlaceholder")}
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text }]}
                />
              </View>
              <Pressable
                onPress={handleSaveName}
                disabled={savingName || fullName.trim() === currentName.trim()}
                style={[
                  styles.saveBtn,
                  {
                    backgroundColor: palette.primary,
                    opacity: savingName || fullName.trim() === currentName.trim() ? 0.5 : 1,
                  },
                ]}
              >
                {savingName ? (
                  <ActivityIndicator size="small" color={palette.primaryText} />
                ) : (
                  <Check size={18} color={palette.primaryText} strokeWidth={2.5} />
                )}
              </Pressable>
            </View>
          </View>

          {/* Password Section */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textMuted }]}>
              {t("profile.passwordLabel")}
            </Text>
            {isGoogleOnly ? (
              <View style={[styles.infoBox, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
                <Text style={[styles.infoText, { color: palette.textMuted }]}>
                  {t("profile.googlePasswordInfo")}
                </Text>
              </View>
            ) : !showPasswordForm ? (
              <Pressable
                onPress={() => {
                  setShowPasswordForm(true);
                  setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
                }}
                style={[styles.actionRow, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <KeyRound size={17} color={palette.accentBar} />
                <Text style={[styles.actionRowText, { color: palette.text }]}>
                  {t("profile.changePassword")}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.passwordForm}>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t("profile.newPassword")}
                  placeholderTextColor={palette.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.passwordInput,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t("profile.confirmPassword")}
                  placeholderTextColor={palette.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.passwordInput,
                    { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <View style={styles.passwordBtns}>
                  <Pressable
                    onPress={() => {
                      setShowPasswordForm(false);
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                    style={[styles.cancelBtn, { borderColor: palette.border, backgroundColor: palette.inputBg }]}
                  >
                    <Text style={[styles.cancelBtnText, { color: palette.text }]}>
                      {t("common.cancel")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSavePassword}
                    disabled={savingPassword}
                    style={[styles.confirmPwdBtn, { backgroundColor: palette.primary }]}
                  >
                    {savingPassword ? (
                      <ActivityIndicator size="small" color={palette.primaryText} />
                    ) : (
                      <Text style={[styles.confirmPwdText, { color: palette.primaryText }]}>
                        {t("profile.updatePassword")}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* Global Sign Out */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: palette.textMuted }]}>
              {t("profile.sessionsLabel")}
            </Text>
            <Pressable
              onPress={handleGlobalSignOut}
              style={[
                styles.globalLogoutBtn,
                { backgroundColor: palette.expenseSoft, borderColor: palette.expense },
              ]}
            >
              <LogOut size={16} color={palette.expense} />
              <Text style={[styles.globalLogoutText, { color: palette.expense }]}>
                {t("profile.signOutAll")}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    width: "100%",
    maxHeight: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  handleWrap: { alignItems: "center", paddingTop: 10 },
  handle: { width: 38, height: 4, borderRadius: 999 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.3 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 18, gap: 18 },
  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  identityMeta: { flex: 1, gap: 3 },
  identityName: { fontSize: 16, fontFamily: "Manrope_800ExtraBold" },
  identityEmail: { fontSize: 12.5, fontFamily: "Manrope_500Medium" },
  badgesRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 4 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: { fontSize: 10.5, fontFamily: "Manrope_700Bold" },
  sinceText: { fontSize: 11, fontFamily: "Manrope_500Medium" },
  section: { gap: 8 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  hint: { fontSize: 12, fontFamily: "Manrope_500Medium", marginTop: -4 },
  inputRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  inputIconWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Manrope_600SemiBold",
    paddingVertical: 8,
  },
  saveBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  infoText: { fontSize: 12.5, fontFamily: "Manrope_500Medium", lineHeight: 18 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  actionRowText: { fontSize: 14, fontFamily: "Manrope_700Bold" },
  passwordForm: { gap: 10 },
  passwordInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 14,
    fontFamily: "Manrope_500Medium",
  },
  passwordBtns: { flexDirection: "row", gap: 8 },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: { fontSize: 13, fontFamily: "Manrope_700Bold" },
  confirmPwdBtn: {
    flex: 1,
    borderRadius: 12,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  confirmPwdText: { fontSize: 13.5, fontFamily: "Manrope_700Bold" },
  globalLogoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  globalLogoutText: { fontSize: 13.5, fontFamily: "Manrope_700Bold" },
});
