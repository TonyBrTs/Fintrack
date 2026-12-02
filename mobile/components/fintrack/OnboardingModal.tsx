import React, { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, type Href } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Cloud,
  FileText,
  LayoutDashboard,
  Repeat,
  ShieldCheck,
  Tag,
  Target,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

interface TourStep {
  key: string;
  route: Href;
  sectionLabel: string;
  title: string;
  description: string;
  whyTitle: string;
  whyBody: string;
  accent: string;
  accentSoft: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

export function getOnboardingStorageKey(userId: string): string {
  return `fintrack_onboarding_v2_${userId}`;
}

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { palette, isDark } = useApp();
  const { permissions } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);

  const steps = useMemo<TourStep[]>(
    () => [
      {
        key: "summary",
        route: "/(tabs)" as Href,
        sectionLabel: "RESUMEN",
        title: "Tu centro de control financiero",
        description:
          "Aquí ves tu balance neto (ingresos menos gastos), tasa de ahorro, gráficos de barras y tendencia mensual, y tus últimos movimientos.",
        whyTitle: "¿Cómo sacarle provecho?",
        whyBody:
          "Usa los filtros de período (Este mes, 7 días, Año o Todo) para detectar rápido si estás gastando más de lo que ganas.",
        accent: "#3B82F6",
        accentSoft: "rgba(59, 130, 246, 0.14)",
        Icon: LayoutDashboard,
      },
      {
        key: "expenses",
        route: "/(tabs)/expenses" as Href,
        sectionLabel: "GASTOS",
        title: "Gastos diarios y Gastos Fijos",
        description:
          "Toca el botón + arriba para registrar cualquier gasto con categoría, método de pago y fecha. También puedes filtrar por rango Desde / Hasta.",
        whyTitle: "¿Por qué existe la pestaña Fijos?",
        whyBody:
          "Alquiler, internet, gimnasio o suscripciones se repiten siempre. Los configuras una sola vez en Fijos y FinTrack genera el gasto automáticamente al llegar la fecha.",
        accent: "#F43F5E",
        accentSoft: "rgba(244, 63, 94, 0.14)",
        Icon: ArrowUpRight,
      },
      {
        key: "incomes",
        route: "/(tabs)/incomes" as Href,
        sectionLabel: "INGRESOS",
        title: "Entradas de dinero e Ingresos Fijos",
        description:
          "Registra salarios, trabajos freelance, ventas o rendimientos y consulta exactamente cuánto entró en cualquier período.",
        whyTitle: "Automatiza tu salario",
        whyBody:
          "En la pestaña Fijos de Ingresos puedes programar cobros semanales, quincenales (15 y fin de mes o cada 15 días) o mensuales para que se sumen solos.",
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.14)",
        Icon: ArrowDownLeft,
      },
      {
        key: "goals",
        route: "/(tabs)/goals" as Href,
        sectionLabel: "METAS",
        title: "Metas de ahorro con aportes reales",
        description:
          "Crea objetivos concretos (fondo de emergencia, viaje, equipo) con monto meta y fecha límite para seguir tu avance en porcentaje.",
        whyTitle: "¿Cómo funcionan los aportes?",
        whyBody:
          "Cuando registras un aporte parcial a una meta, FinTrack actualiza tu barra de progreso y deja constancia automática en tus movimientos.",
        accent: "#F59E0B",
        accentSoft: "rgba(245, 158, 11, 0.15)",
        Icon: Target,
      },
      {
        key: "categories",
        route: "/(tabs)/account" as Href,
        sectionLabel: "CUENTA · CATEGORÍAS",
        title: "Crea tus propias categorías",
        description:
          "En Cuenta → Categorías personalizadas puedes crear las categorías que necesites para gastos o ingresos eligiendo su color e ícono.",
        whyTitle: "Siempre a la mano",
        whyBody:
          "Tus categorías personalizadas aparecen primero en las listas y selectores, y si borras alguna, sus movimientos anteriores se reasignan a Otros sin perder historial.",
        accent: "#8B5CF6",
        accentSoft: "rgba(139, 92, 246, 0.14)",
        Icon: Tag,
      },
      {
        key: "reports",
        route: "/(tabs)" as Href,
        sectionLabel: "REPORTES",
        title: "Estados de cuenta en PDF y Excel",
        description:
          "Desde Resumen o Cuenta entra a Reportes para generar un Estado de Cuenta formal con resumen, detalle de movimientos y metas.",
        whyTitle: "Elige cómo usarlo",
        whyBody:
          "El PDF se abre directo con tu visor favorito del teléfono (Adobe, Drive, etc.) y el CSV se exporta con formato listo para abrir en Excel.",
        accent: "#06B6D4",
        accentSoft: "rgba(6, 182, 212, 0.14)",
        Icon: FileText,
      },
      {
        key: "offline",
        route: "/(tabs)/account" as Href,
        sectionLabel: permissions.canAccessVault ? "CUENTA · OFFLINE Y BÓVEDA" : "CUENTA · OFFLINE",
        title: permissions.canAccessVault
          ? "Moneda, modo sin conexión y Bóveda"
          : "Moneda y modo sin conexión",
        description: permissions.canAccessVault
          ? "Aquí cambias tu moneda principal y tema. Además trabajas sin internet y cuentas con tu Bóveda de tarjetas cifrada con PIN y huella."
          : "En Cuenta puedes cambiar tu moneda principal y el tema visual. La app guarda tus cambios localmente si pierdes señal.",
        whyTitle: "Sincronización automática",
        whyBody:
          "Cuando vuelve el internet, el ícono de nube reintenta cada 5 segundos y sube tus cambios solos. Puedes repetir este recorrido desde Cuenta → Ver tutorial.",
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.14)",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  useEffect(() => {
    if (!visible) return;
    setStepIndex(0);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const step = steps[stepIndex];
    if (step) {
      router.navigate(step.route);
    }
  }, [visible, stepIndex, steps, router]);

  if (!visible) return null;

  const current = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const StepIcon = current.Icon;

  const triggerHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleFinish = () => {
    triggerHaptic();
    router.navigate("/(tabs)" as Href);
    onClose();
  };

  const handleNext = () => {
    if (isLast) {
      handleFinish();
      return;
    }
    triggerHaptic();
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handlePrev = () => {
    if (isFirst) return;
    triggerHaptic();
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      {/* Subtle scrim so the real underlying screen stays clearly visible */}
      <Pressable
        style={[
          styles.topScrim,
          { backgroundColor: isDark ? "rgba(3, 6, 14, 0.42)" : "rgba(15, 23, 42, 0.24)" },
        ]}
        onPress={() => {}}
      />

      {/* Floating Guided Tour Sheet */}
      <View
        style={[
          styles.sheetWrap,
          { paddingBottom: Math.max(insets.bottom, 14) + 8 },
        ]}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.card,
              borderColor: `${current.accent}55`,
            },
          ]}
        >
          {/* Top bar */}
          <View style={styles.topRow}>
            <View style={[styles.stepPill, { backgroundColor: current.accentSoft }]}>
              <StepIcon size={13} color={current.accent} strokeWidth={2.4} />
              <Text style={[styles.stepPillText, { color: current.accent }]}>
                {stepIndex + 1}/{steps.length} · {current.sectionLabel}
              </Text>
            </View>
            <Pressable
              onPress={handleFinish}
              hitSlop={10}
              style={({ pressed }) => [styles.skipBtn, { opacity: pressed ? 0.65 : 1 }]}
            >
              <Text style={[styles.skipText, { color: palette.textMuted }]}>Saltar</Text>
              <X size={15} color={palette.textMuted} />
            </Pressable>
          </View>

          {/* Title & main explanation */}
          <View style={styles.copyWrap}>
            <Text style={[styles.title, { color: palette.text }]}>{current.title}</Text>
            <Text style={[styles.description, { color: palette.textMuted }]}>
              {current.description}
            </Text>
          </View>

          {/* Practical "Why / How" callout */}
          <View
            style={[
              styles.whyBox,
              {
                backgroundColor: palette.inputBg,
                borderColor: palette.border,
                borderLeftColor: current.accent,
              },
            ]}
          >
            <View style={styles.whyHeader}>
              {current.key === "expenses" || current.key === "incomes" ? (
                <Repeat size={13} color={current.accent} strokeWidth={2.4} />
              ) : null}
              <Text style={[styles.whyTitle, { color: current.accent }]}>
                {current.whyTitle}
              </Text>
            </View>
            <Text style={[styles.whyBody, { color: palette.text }]}>{current.whyBody}</Text>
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

          {/* Navigation Controls */}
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
              <Text style={styles.primaryBtnText}>
                {isLast ? "Empezar a usar FinTrack" : "Siguiente sección"}
              </Text>
              {isLast ? (
                <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
              ) : (
                <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.4} />
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "flex-end",
    zIndex: 50,
  },
  topScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetWrap: {
    paddingHorizontal: 14,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1.2,
    padding: 18,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 14,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 10.5,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: 0.5,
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
  copyWrap: {
    gap: 5,
  },
  title: {
    fontSize: 18,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 13,
    fontFamily: "Manrope_500Medium",
    lineHeight: 19,
  },
  whyBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 3.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  whyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  whyTitle: {
    fontSize: 11.5,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: 0.2,
  },
  whyBody: {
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
    height: 6,
    borderRadius: 999,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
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
    paddingHorizontal: 14,
    minHeight: 44,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontFamily: "Manrope_700Bold",
  },
});
