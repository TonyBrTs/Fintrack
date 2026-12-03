import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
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
import { File } from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as IntentLauncher from "expo-intent-launcher";
import {
  Camera,
  Check,
  KeyRound,
  LogOut,
  Monitor,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth, type ActiveSession } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import { UserAvatar } from "@/components/fintrack/UserAvatar";
import { formatDateDDMMYYYY } from "@/lib/format";

function describeDevice(ua: string, isEn: boolean): { title: string; isMobile: boolean } {
  const s = (ua || "").toLowerCase();
  if (!s) return { title: isEn ? "Unknown device" : "Dispositivo desconocido", isMobile: false };
  if (s.includes("okhttp") || s.includes("dalvik")) {
    return { title: "FinTrack App · Android", isMobile: true };
  }
  if (s.includes("cfnetwork") || (s.includes("expo") && s.includes("ios"))) {
    return { title: "FinTrack App · iOS", isMobile: true };
  }

  let browser = isEn ? "Web browser" : "Navegador web";
  if (s.includes("opr/") || s.includes("opera")) browser = "Opera";
  else if (s.includes("edg/")) browser = "Edge";
  else if (s.includes("firefox/")) browser = "Firefox";
  else if (s.includes("chrome/") || s.includes("crios/")) browser = "Chrome";
  else if (s.includes("safari/")) browser = "Safari";

  let os = "";
  let isMobile = false;
  if (s.includes("android")) {
    os = "Android";
    isMobile = true;
  } else if (s.includes("iphone") || s.includes("ipad")) {
    os = s.includes("ipad") ? "iPad" : "iPhone";
    isMobile = true;
  } else if (s.includes("windows")) {
    os = "Windows";
  } else if (s.includes("mac os") || s.includes("macintosh")) {
    os = "macOS";
  } else if (s.includes("linux")) {
    os = "Linux";
  }

  return { title: os ? `${browser} · ${os}` : browser, isMobile };
}

function formatRelativeTime(iso: string, isEn: boolean): string {
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return isEn ? "Active now" : "Activo ahora";
  if (diffMin < 60) return isEn ? `${diffMin}m ago` : `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return isEn ? `${diffH}h ago` : `Hace ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return isEn ? `${diffD}d ago` : `Hace ${diffD} d`;
  return formatDateDDMMYYYY(iso);
}

function detectImageMime(bytes: Uint8Array): string {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return "image/jpeg";
}

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const { palette, language, t } = useApp();
  const isEn = language === "en";
  const {
    user,
    updateProfileName,
    updateProfileAvatar,
    updatePassword,
    getActiveSessions,
    revokeSession,
    signOutAllDevices,
  } = useAuth();
  const { confirm, toast } = useFeedback();
  const insets = useSafeAreaInsets();

  const currentName = (user?.user_metadata?.full_name as string | undefined) || "";
  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const primaryProvider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const isGoogleOnly =
    primaryProvider === "google" && !providers.includes("email");

  const [fullName, setFullName] = useState(currentName);
  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await getActiveSessions();
      if (!res.error) {
        setSessions(res.data);
      }
    } finally {
      setLoadingSessions(false);
    }
  }, [getActiveSessions]);

  useEffect(() => {
    if (visible) {
      setFullName((user?.user_metadata?.full_name as string | undefined) || "");
      setShowPasswordForm(false);
      setNewPassword("");
      setConfirmPassword("");
      loadSessions();
    }
  }, [visible, user?.user_metadata?.full_name, loadSessions]);

  const handleRevokeSession = (item: ActiveSession, deviceTitle: string) => {
    confirm({
      title: isEn ? "Close session" : "Cerrar sesión remota",
      message: isEn
        ? `Sign out "${deviceTitle}"?`
        : `¿Cerrar la sesión en "${deviceTitle}"?`,
      confirmLabel: isEn ? "Sign out" : "Cerrar",
      destructive: true,
      onConfirm: async () => {
        setRevokingId(item.id);
        try {
          const res = await revokeSession(item.id);
          if (res.error) {
            toast(res.error, "error");
            return;
          }
          setSessions((prev) => prev.filter((s) => s.id !== item.id));
          toast(isEn ? "Session closed" : "Sesión cerrada", "success");
        } finally {
          setRevokingId(null);
        }
      },
    });
  };

  const handlePickAvatar = async () => {
    if (Platform.OS !== "android") {
      toast(
        isEn
          ? "Photo picker is available on Android and Web."
          : "El selector de foto está disponible en Android y Web.",
        "info"
      );
      return;
    }
    try {
      const result = await IntentLauncher.startActivityAsync("android.intent.action.GET_CONTENT", {
        type: "image/*",
        category: "android.intent.category.OPENABLE",
      });
      if (result.resultCode !== IntentLauncher.ResultCode.Success || !result.data) {
        return;
      }

      setUploadingAvatar(true);
      const bytes = await new File(result.data).bytes();
      if (bytes.length === 0) {
        toast(isEn ? "Could not read selected image." : "No se pudo leer la imagen.", "error");
        return;
      }
      if (bytes.length > 5 * 1024 * 1024) {
        toast(
          isEn ? "Image must be smaller than 5 MB." : "La imagen debe pesar menos de 5 MB.",
          "error"
        );
        return;
      }

      const mime = detectImageMime(bytes);
      const res = await updateProfileAvatar(bytes, mime);
      if (res.error) {
        toast(res.error, "error");
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast(isEn ? "Profile photo updated" : "Foto de perfil actualizada", "success");
    } catch (err) {
      toast(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not update photo."
            : "No se pudo actualizar la foto.",
        "error"
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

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
            <Pressable
              onPress={handlePickAvatar}
              disabled={uploadingAvatar}
              style={({ pressed }) => [styles.avatarPress, { opacity: pressed ? 0.78 : 1 }]}
            >
              <UserAvatar user={user} size={60} />
              <View
                style={[
                  styles.cameraBadge,
                  { backgroundColor: palette.primary, borderColor: palette.card },
                ]}
              >
                {uploadingAvatar ? (
                  <ActivityIndicator size={10} color={palette.primaryText} />
                ) : (
                  <Camera size={11} color={palette.primaryText} strokeWidth={2.5} />
                )}
              </View>
            </Pressable>
            <View style={styles.identityMeta}>
              <Text style={[styles.identityName, { color: palette.text }]} numberOfLines={1}>
                {currentName || user?.email || (isEn ? "User" : "Usuario")}
              </Text>
              <Text style={[styles.identityEmail, { color: palette.textMuted }]} numberOfLines={1}>
                {user?.email}
              </Text>
              <Pressable onPress={handlePickAvatar} disabled={uploadingAvatar} hitSlop={6}>
                <Text style={[styles.changePhotoLink, { color: palette.accentBar }]}>
                  {uploadingAvatar
                    ? isEn
                      ? "Uploading photo..."
                      : "Subiendo foto..."
                    : isEn
                      ? "Change profile photo"
                      : "Cambiar foto de perfil"}
                </Text>
              </Pressable>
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

          {/* Active Sessions List + Global Sign Out */}
          <View style={styles.section}>
            <View style={styles.sessionsHeaderRow}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {t("profile.sessionsLabel")} {sessions.length > 0 ? `(${sessions.length})` : ""}
              </Text>
              <Pressable
                onPress={loadSessions}
                disabled={loadingSessions}
                hitSlop={8}
                style={({ pressed }) => [styles.refreshBtn, { opacity: pressed ? 0.6 : 1 }]}
              >
                <RefreshCw size={13} color={palette.textMuted} />
              </Pressable>
            </View>

            <View
              style={[
                styles.sessionsCard,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              {loadingSessions && sessions.length === 0 ? (
                <View style={styles.sessionsLoading}>
                  <ActivityIndicator size="small" color={palette.textMuted} />
                </View>
              ) : sessions.length === 0 ? (
                <Text style={[styles.sessionsEmpty, { color: palette.textMuted }]}>
                  {isEn ? "No active sessions found." : "No se encontraron sesiones activas."}
                </Text>
              ) : (
                sessions.map((item, idx) => {
                  const dev = describeDevice(item.user_agent, isEn);
                  const DeviceIcon = dev.isMobile ? Smartphone : Monitor;
                  const when = formatRelativeTime(item.updated_at || item.created_at, isEn);
                  const isRevoking = revokingId === item.id;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.sessionRow,
                        idx < sessions.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: palette.hairline,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.deviceIconBox,
                          {
                            backgroundColor: item.is_current
                              ? palette.incomeSoft
                              : palette.primarySoft,
                          },
                        ]}
                      >
                        <DeviceIcon
                          size={15}
                          color={item.is_current ? palette.income : palette.accentBar}
                        />
                      </View>
                      <View style={styles.sessionMeta}>
                        <View style={styles.sessionTitleRow}>
                          <Text
                            style={[styles.sessionTitle, { color: palette.text }]}
                            numberOfLines={1}
                          >
                            {dev.title}
                          </Text>
                          {item.is_current ? (
                            <View
                              style={[styles.currentPill, { backgroundColor: palette.incomeSoft }]}
                            >
                              <Text style={[styles.currentPillText, { color: palette.income }]}>
                                {isEn ? "This device" : "Este dispositivo"}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text
                          style={[styles.sessionSub, { color: palette.textMuted }]}
                          numberOfLines={1}
                        >
                          {when}
                          {item.ip ? ` · ${item.ip}` : ""}
                        </Text>
                      </View>
                      {!item.is_current ? (
                        <Pressable
                          onPress={() => handleRevokeSession(item, dev.title)}
                          disabled={isRevoking}
                          hitSlop={8}
                          style={[styles.revokeBtn, { backgroundColor: palette.expenseSoft }]}
                        >
                          {isRevoking ? (
                            <ActivityIndicator size="small" color={palette.expense} />
                          ) : (
                            <Trash2 size={14} color={palette.expense} />
                          )}
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>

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
  avatarPress: {
    position: "relative",
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  changePhotoLink: {
    fontSize: 11.5,
    fontFamily: "Manrope_700Bold",
    marginTop: 2,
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
  sessionsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  refreshBtn: {
    padding: 4,
  },
  sessionsCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  sessionsLoading: {
    paddingVertical: 16,
    alignItems: "center",
  },
  sessionsEmpty: {
    fontSize: 12.5,
    fontFamily: "Manrope_500Medium",
    textAlign: "center",
    paddingVertical: 14,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  deviceIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  sessionMeta: {
    flex: 1,
    gap: 2,
  },
  sessionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  sessionTitle: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
    flexShrink: 1,
  },
  currentPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  currentPillText: {
    fontSize: 10,
    fontFamily: "Manrope_700Bold",
  },
  sessionSub: {
    fontSize: 11.5,
    fontFamily: "Manrope_500Medium",
  },
  revokeBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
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
