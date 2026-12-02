import React, { useEffect, useMemo, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  Cloud,
  FileText,
  LayoutDashboard,
  Repeat,
  ShieldCheck,
  Target,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

interface OnboardingStep {
  key: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  accent: string;
  accentSoft: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

export function getOnboardingStorageKey(userId: string): string {
  return `fintrack_onboarding_v1_${userId}`;
}

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { palette, isDark } = useApp();
  const { permissions } = useAuth();
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (visible) setStepIndex(0);
  }, [visible]);

  const steps = useMemo<OnboardingStep[]>(() => {
    const base: OnboardingStep[] = [
      {
        key: "summary",
        badge: "RESUMEN",
        title: "Tu salud financiera de un vistazo",
        description:
          "Visualiza tu balance neto, tasa de ahorro, ingresos y gastos del período con gráficos de barras y tendencia mensual.",
        highlights: [
          "Cambia entre este mes, últimos 7 días, año o todo el historial.",
          "Revisa en qué categorías se concentra tu gasto.",
        ],
        accent: "#3B82F6",
        accentSoft: "rgba(59, 130, 246, 0.14)",
        Icon: LayoutDashboard,
      },
      {
        key: "transactions",
        badge: "GASTOS E INGRESOS",
        title: "Registra movimientos en segundos",
        description:
          "Anota gastos e ingresos con categoría, método de pago y fecha. Busca o filtra cualquier rango cuando lo necesites.",
        highlights: [
          "Toca el botón + para registrar o toca una fila para editar o eliminar.",
          "Filtra por rango de fechas personalizado (Desde / Hasta).",
        ],
        accent: "#F43F5E",
        accentSoft: "rgba(244, 63, 94, 0.14)",
        Icon: ArrowUpDown,
      },
      {
        key: "recurring",
        badge: "MOVIMIENTOS FIJOS",
        title: "Automatiza pagos y cobros recurrentes",
        description:
          "Configura alquiler, suscripciones, servicios o salario dentro de la pestaña Fijos en Gastos e Ingresos.",
        highlights: [
          "Soporta frecuencias semanal, quincenal, mensual y anual.",
          "Se registran automáticamente al llegar la fecha sin repetirlos a mano.",
        ],
        accent: "#8B5CF6",
        accentSoft: "rgba(139, 92, 246, 0.14)",
        Icon: Repeat,
      },
      {
        key: "goals",
        badge: "METAS Y CATEGORÍAS",
        title: "Ahorra con objetivos y categorías propias",
        description:
          "Crea metas con monto objetivo y fecha límite, y personaliza tus propias categorías con color e ícono en Cuenta.",
        highlights: [
          "Registra aportes parciales y sigue tu progreso en tiempo real.",
          "Tus categorías personalizadas aparecen siempre primero.",
        ],
        accent: "#F59E0B",
        accentSoft: "rgba(245, 158, 11, 0.15)",
        Icon: Target,
      },
      {
        key: "reports",
        badge: "REPORTES",
        title: "Estados de cuenta en PDF y Excel",
        description:
          "Genera reportes ejecutivos listos para abrir en tu visor PDF favorito o exportar a CSV para hojas de cálculo.",
        highlights: [
          "Incluye resumen financiero, movimientos detallados y metas.",
          "Filtra por período y tipo antes de generar el documento.",
        ],
        accent: "#06B6D4",
        accentSoft: "rgba(6, 182, 212, 0.14)",
        Icon: FileText,
      },
      {
        key: "sync",
        badge: permissions.canAccessVault ? "OFFLINE Y BÓVEDA" : "MODO OFFLINE",
        title: permissions.canAccessVault
          ? "Sin conexión y Bóveda cifrada"
          : "Funciona incluso sin internet",
        description: permissions.canAccessVault
          ? "Tus cambios se guardan localmente y se sincronizan solos al volver la señal. Tu Bóveda protege tarjetas con PIN y huella."
          : "Registra o edita movimientos aunque pierdas señal: la app guarda todo en tu teléfono y sincroniza automáticamente al reconectar.",
        highlights: permissions.canAccessVault
          ? [
              "El ícono de nube en la esquina indica el estado de sincronización.",
              "Las tarjetas de la Bóveda se cifran en tu dispositivo antes de guardarse.",
            ]
          : [
              "El ícono de nube en la esquina muestra si estás conectado o con pendientes.",
              "Puedes ver esta guía cuando quieras desde Cuenta.",
            ],
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.14)",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ];
    return base;
  }, [permissions.canAccessVault]);

  const current = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const StepIcon = current.Icon;

  const triggerHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleNext = () => {
    triggerHaptic();
    if (isLast) {
      onClose();
    } else {
      setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
    }
  };

  const handlePrev = () => {
    if (isFirst) return;
    triggerHaptic();
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: isDark ? "rgba(3, 6, 14, 0.82)" : "rgba(15, 23, 42, 0.56)",
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
            },
          ]}
        >
          {/* Top bar: step counter + skip */}
          <View style={styles.topRow}>
            <View style={[styles.stepPill, { backgroundColor: current.accentSoft }]}>
              <Text style={[styles.stepPillText, { color: current.accent }]}>
                {stepIndex + 1} / {steps.length} · {current.badge}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.skipBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Text style={[styles.skipText, { color: palette.textMuted }]}>Saltar</Text>
              <X size={15} color={palette.textMuted} />
            </Pressable>
          </View>

          {/* Hero Icon */}
          <View style={styles.heroWrap}>
            <View
              style={[
                styles.iconOuterRing,
                { backgroundColor: current.accentSoft, borderColor: `${current.accent}35` },
              ]}
            >
              <View style={[styles.iconInner, { backgroundColor: current.accent }]}>
                <StepIcon size={28} color="#FFFFFF" strokeWidth={2.2} />
              </View>
            </View>
          </View>

          {/* Title & Description */}
          <View style={styles.copyWrap}>
            <Text style={[styles.title, { color: palette.text }]}>{current.title}</Text>
            <Text style={[styles.description, { color: palette.textMuted }]}>
              {current.description}
            </Text>
          </View>

          {/* Highlights Box */}
          <View
            style={[
              styles.highlightsBox,
              { backgroundColor: palette.inputBg, borderColor: palette.border },
            ]}
          >
            {current.highlights.map((item, idx) => (
              <View key={idx} style={styles.highlightRow}>
                <View style={[styles.highlightDot, { backgroundColor: current.accent }]} />
                <Text style={[styles.highlightText, { color: palette.text }]}>{item}</Text>
              </View>
            ))}
          </View>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {steps.map((s, idx) => {
              const active = idx === stepIndex;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => {
                    triggerHaptic();
                    setStepIndex(idx);
                  }}
                  hitSlop={8}
                  style={[
                    styles.dot,
                    {
                      width: active ? 22 : 7,
                      backgroundColor: active ? current.accent : palette.border,
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Footer Buttons */}
          <View style={styles.footerRow}>
            {!isFirst ? (
              <Pressable
                onPress={handlePrev}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <ArrowLeft size={16} color={palette.text} />
                <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Atrás</Text>
              </Pressable>
            ) : (
              <View style={styles.spacer} />
            )}

            <Pressable
              onPress={handleNext}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: current.accent,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text style={styles.primaryBtnText}>{isLast ? "Empezar" : "Siguiente"}</Text>
              {isLast ? (
                <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
              ) : (
                <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.4} />
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 10,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: 0.6,
  },
  skipBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  skipText: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
  heroWrap: {
    alignItems: "center",
    paddingTop: 4,
  },
  iconOuterRing: {
    width: 78,
    height: 78,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconInner: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  copyWrap: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 20,
    fontFamily: "Manrope_800ExtraBold",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 13.5,
    fontFamily: "Manrope_500Medium",
    textAlign: "center",
    lineHeight: 20,
  },
  highlightsBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  highlightDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginTop: 6,
  },
  highlightText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: "Manrope_500Medium",
    lineHeight: 18,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 2,
  },
  dot: {
    height: 7,
    borderRadius: 999,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 2,
  },
  spacer: {
    flex: 1,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontFamily: "Manrope_700Bold",
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 14,
    paddingHorizontal: 18,
    minHeight: 46,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
});
