import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Lock, Mail, User, Wallet } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/contexts/AppContext";

export default function LoginScreen() {
  const { signIn, signUp, resetPassword } = useAuth();
  const { palette } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg("Ingresa tu correo y contraseña.");
      return;
    }

    if (mode === "register" && password.length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres.");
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
          setInfoMsg("Cuenta creada. Revisa tu correo si requiere confirmación o inicia sesión.");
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
      setErrorMsg("Escribe tu correo arriba para enviarte el enlace de recuperación.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPassword(email);
      if (res.error) setErrorMsg(res.error);
      else setInfoMsg("Te enviamos un enlace para restablecer tu contraseña.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.brandBlock}>
              <View style={[styles.logoBox, { backgroundColor: "rgba(59, 130, 246, 0.14)", borderColor: palette.border, borderWidth: 1 }]}>
                <Wallet size={28} color={palette.accentBar} />
              </View>
            <Text style={[styles.brandTitle, { color: palette.text }]}>FinTrack</Text>
            <Text style={[styles.brandSubtitle, { color: palette.textMuted }]}>
              Control financiero y patrimonial personal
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
                  Iniciar sesión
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
                  Crear cuenta
                </Text>
              </Pressable>
            </View>

            {mode === "register" && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.textMuted }]}>NOMBRE COMPLETO</Text>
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
                    placeholder="Tu nombre"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text }]}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.textMuted }]}>CORREO ELECTRÓNICO</Text>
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
                  placeholder="nombre@correo.com"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text }]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.textMuted }]}>CONTRASEÑA</Text>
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

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: palette.primary,
                  opacity: submitting || pressed ? 0.85 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={palette.primaryText} />
              ) : (
                <Text style={[styles.submitText, { color: palette.primaryText }]}>
                  {mode === "login" ? "Entrar a FinTrack" : "Registrar cuenta"}
                </Text>
              )}
            </Pressable>

            {mode === "login" ? (
              <Pressable onPress={handleForgotPassword} disabled={submitting} style={styles.forgotBtn}>
                <Text style={[styles.forgotText, { color: palette.textMuted }]}>
                  ¿Olvidaste tu contraseña?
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
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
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
    fontWeight: "700",
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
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
    paddingVertical: 10,
  },
  alertBox: {
    borderRadius: 12,
    padding: 12,
  },
  alertText: {
    fontSize: 13,
    fontWeight: "600",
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
    fontWeight: "700",
  },
  forgotBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
