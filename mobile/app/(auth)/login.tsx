import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Lock, Mail, User } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/contexts/AppContext";
import { AppButton } from "@/components/fintrack/AppButton";

function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();
  const { palette, language, t } = useApp();
  const isEn = language === "en";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) setErrorMsg(res.error);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg(
        isEn ? "Enter your email and password." : "Ingresa tu correo y contraseña."
      );
      return;
    }

    if (mode === "register" && password.length < 6) {
      setErrorMsg(
        isEn
          ? "Password must be at least 6 characters."
          : "La contraseña debe tener al menos 6 caracteres."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await signIn(email, password);
        if (res.error) setErrorMsg(res.error);
      } else {
        const res = await signUp(email, password, fullName);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          setInfoMsg(
            isEn
              ? "Account created. Check your email if confirmation is required, or sign in."
              : "Cuenta creada. Revisa tu correo si requiere confirmación o inicia sesión."
          );
          setMode("login");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg(
        isEn
          ? "Enter your email above to receive the recovery link."
          : "Escribe tu correo arriba para enviarte el enlace de recuperación."
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPassword(email);
      if (res.error) setErrorMsg(res.error);
      else
        setInfoMsg(
          isEn
            ? "We sent you a link to reset your password."
            : "Te enviamos un enlace para restablecer tu contraseña."
        );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior="padding"
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.brandBlock}>
              <View style={[styles.logoBox, { backgroundColor: "#090D16", borderColor: palette.border, borderWidth: 1 }]}>
                <Image
                  source={require("../../assets/images/logo.png")}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
            <Text style={[styles.brandTitle, { color: palette.text }]}>FinTrack</Text>
            <Text style={[styles.brandSubtitle, { color: palette.textMuted }]}>
              {t("auth.subtitle")}
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={[styles.modeSwitch, { backgroundColor: palette.inputBg }]}>
              <Pressable
                onPress={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                style={[
                  styles.modeBtn,
                  mode === "login" && { backgroundColor: palette.primary },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: mode === "login" ? palette.primaryText : palette.textMuted },
                  ]}
                >
                  {t("auth.signIn")}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                style={[
                  styles.modeBtn,
                  mode === "register" && { backgroundColor: palette.primary },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: mode === "register" ? palette.primaryText : palette.textMuted },
                  ]}
                >
                  {t("auth.signUp")}
                </Text>
              </Pressable>
            </View>

            {mode === "register" && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.textMuted }]}>
                  {t("auth.fullName").toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.inputRow,
                    { backgroundColor: palette.inputBg, borderColor: palette.border },
                  ]}
                >
                  <User size={18} color={palette.textMuted} />
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={isEn ? "Your name" : "Tu nombre"}
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text }]}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {t("auth.email").toUpperCase()}
              </Text>
              <View
                style={[
                  styles.inputRow,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Mail size={18} color={palette.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={isEn ? "name@email.com" : "nombre@correo.com"}
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text }]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {t("auth.password").toUpperCase()}
              </Text>
              <View
                style={[
                  styles.inputRow,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Lock size={18} color={palette.textMuted} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text }]}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  textContentType="password"
                />
              </View>
            </View>

            {errorMsg && (
              <View style={[styles.alertBox, { backgroundColor: palette.expenseSoft }]}>
                <Text style={[styles.alertText, { color: palette.expense }]}>{errorMsg}</Text>
              </View>
            )}

            {infoMsg && (
              <View style={[styles.alertBox, { backgroundColor: palette.incomeSoft }]}>
                <Text style={[styles.alertText, { color: palette.income }]}>{infoMsg}</Text>
              </View>
            )}

            <AppButton
              label={
                mode === "login"
                  ? isEn
                    ? "Sign in to FinTrack"
                    : "Entrar a FinTrack"
                  : isEn
                    ? "Create account"
                    : "Registrar cuenta"
              }
              variant="primary"
              loading={submitting}
              disabled={googleLoading}
              onPress={handleSubmit}
              style={{ marginTop: 4 }}
            />

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
              <Text style={[styles.dividerText, { color: palette.textMuted }]}>
                {isEn ? "or continue with" : "o continúa con"}
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
            </View>

            <Pressable
              onPress={handleGoogleSignIn}
              disabled={submitting || googleLoading}
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: palette.border,
                  opacity: pressed || submitting || googleLoading ? 0.78 : 1,
                },
              ]}
            >
              {googleLoading ? (
                <ActivityIndicator size="small" color={palette.text} />
              ) : (
                <>
                  <GoogleIcon size={18} />
                  <Text style={[styles.googleText, { color: palette.text }]}>
                    {t("auth.continueGoogle")}
                  </Text>
                </>
              )}
            </Pressable>

            {mode === "login" ? (
              <Pressable
                onPress={handleForgotPassword}
                disabled={submitting || googleLoading}
                style={styles.forgotBtn}
              >
                <Text style={[styles.forgotText, { color: palette.textMuted }]}>
                  {t("auth.forgot")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  brandBlock: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    padding: 10,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  brandTitle: {
    fontSize: 28,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    fontFamily: "Manrope_400Regular",
    marginTop: 4,
    textAlign: "center",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  modeSwitch: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modeText: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Manrope_400Regular",
    paddingVertical: 10,
  },
  alertBox: {
    borderRadius: 12,
    padding: 12,
  },
  alertText: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
  },
  submitBtn: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Manrope_700Bold",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontFamily: "Manrope_500Medium",
  },
  googleBtn: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleText: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  forgotBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  forgotText: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
  },
});
