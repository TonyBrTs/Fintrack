import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, type Href } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  FileText,
  LayoutDashboard,
  Plus,
  Repeat,
  ShieldCheck,
  Tag,
  Target,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { measureTourTarget, type TourRect } from "@/components/fintrack/TourTarget";

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

interface TourStep {
  key: string;
  route: Href;
  targetId?: string;
  targetRadius?: number;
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
  return `fintrack_onboarding_v3_${userId}`;
}

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { palette, isDark } = useApp();
  const { permissions } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [targetRect, setTargetRect] = useState<TourRect | null>(null);

  // Smooth step transition animations (content fade + slide)
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentTranslateX = useRef(new Animated.Value(0)).current;

  // Smooth contour ring entrance + subtle breathing pulse
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.95)).current;

  const steps = useMemo<TourStep[]>(
    () => [
      {
        key: "summary-balance",
        route: "/(tabs)" as Href,
        targetId: "summary-balance",
        targetRadius: 22,
        sectionLabel: "RESUMEN · BALANCE",
        title: "Tu balance y accesos rápidos",
        description:
          "Esta tarjeta remarcada muestra tu saldo real (ingresos menos gastos), tu porcentaje de ahorro y accesos rápidos para registrar un gasto o ingreso.",
        whyTitle: "Gráficos descriptivos debajo",
        whyBody:
          "Si bajas un poco en Resumen verás tu gráfico de barras mensual (toca cualquier mes para ver sus montos exactos) y la distribución por categorías.",
        accent: "#3B82F6",
        accentSoft: "rgba(59, 130, 246, 0.16)",
        Icon: LayoutDashboard,
      },
      {
        key: "summary-reports",
        route: "/(tabs)" as Href,
        targetId: "summary-reports",
        targetRadius: 18,
        sectionLabel: "RESUMEN · REPORTES",
        title: "Estados de cuenta en PDF y Excel",
        description:
          "Desde este botón entras directo a Reportes para generar tu Estado de Cuenta oficial con resumen, detalle de movimientos y metas.",
        whyTitle: "Ábrelo en tu app favorita",
        whyBody:
          "Puedes filtrar por período o rango personalizado, abrir el PDF con tu lector preferido (Adobe, Drive, etc.) o exportar a CSV para Excel.",
        accent: "#06B6D4",
        accentSoft: "rgba(6, 182, 212, 0.16)",
        Icon: FileText,
      },
      {
        key: "expense-add",
        route: "/(tabs)/expenses" as Href,
        targetId: "expense-add-btn",
        targetRadius: 999,
        sectionLabel: "GASTOS · REGISTRAR",
        title: "Botón para anotar gastos diarios",
        description:
          "Toca este botón remarcado arriba a la derecha cada vez que hagas una compra o pago. Eliges monto, categoría, método de pago y fecha.",
        whyTitle: "Búsqueda y rango de fechas",
        whyBody:
          "Puedes buscar cualquier gasto por nombre, filtrar por período o usar un rango personalizado Desde / Hasta.",
        accent: "#F43F5E",
        accentSoft: "rgba(244, 63, 94, 0.16)",
        Icon: Plus,
      },
      {
        key: "expense-fixed",
        route: "/(tabs)/expenses" as Href,
        targetId: "expense-tabs",
        targetRadius: 15,
        sectionLabel: "GASTOS · FIJOS",
        title: "¿Por qué existe la pestaña Fijos?",
        description:
          "Aquí alternas entre tus Movimientos normales y tus Gastos Fijos (alquiler, internet, gimnasio, suscripciones o préstamos).",
        whyTitle: "Se generan solos cada período",
        whyBody:
          "Los configuras una sola vez con frecuencia semanal, quincenal o mensual y FinTrack crea el gasto automáticamente cuando llega su fecha.",
        accent: "#8B5CF6",
        accentSoft: "rgba(139, 92, 246, 0.16)",
        Icon: Repeat,
      },
      {
        key: "income-add",
        route: "/(tabs)/incomes" as Href,
        targetId: "income-add-btn",
        targetRadius: 999,
        sectionLabel: "INGRESOS · REGISTRAR",
        title: "Controla tus entradas y salario fijo",
        description:
          "Con este botón registras salarios, trabajos freelance, ventas o rendimientos. También tienes la pestaña Fijos justo debajo.",
        whyTitle: "Automatiza tu pago quincenal",
        whyBody:
          "Programa tu salario (días 15 y fin de mes, cada 15 días o mensual) en Fijos para que se sume automáticamente a tu balance sin escribirlo cada vez.",
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.16)",
        Icon: ArrowDownLeft,
      },
      {
        key: "goal-add",
        route: "/(tabs)/goals" as Href,
        targetId: "goal-add-btn",
        targetRadius: 999,
        sectionLabel: "METAS DE AHORRO",
        title: "Crea objetivos y haz aportes parciales",
        description:
          "Usa este botón para definir metas concretas (fondo de emergencia, viaje, equipo) con monto objetivo y fecha límite.",
        whyTitle: "¿Cómo funcionan los aportes?",
        whyBody:
          "Cada vez que aportas a una meta, FinTrack actualiza el porcentaje de avance y registra automáticamente el movimiento en tu historial.",
        accent: "#F59E0B",
        accentSoft: "rgba(245, 158, 11, 0.16)",
        Icon: Target,
      },
      {
        key: "account-categories",
        route: "/(tabs)/account" as Href,
        targetId: "account-categories",
        targetRadius: 16,
        sectionLabel: "CUENTA · CATEGORÍAS",
        title: "Crea tus propias categorías",
        description:
          "Toca esta fila para crear categorías personalizadas de gastos o ingresos eligiendo su color e ícono desde un desplegable.",
        whyTitle: "Siempre primero en tus listas",
        whyBody:
          "Tus categorías propias aparecen primero al crear movimientos. Si borras alguna, sus registros pasados pasan a Otros sin perder historial.",
        accent: "#6366F1",
        accentSoft: "rgba(99, 102, 241, 0.16)",
        Icon: Tag,
      },
      {
        key: "account-offline",
        route: "/(tabs)/account" as Href,
        sectionLabel: permissions.canAccessVault ? "CUENTA · OFFLINE Y BÓVEDA" : "CUENTA · OFFLINE",
        title: permissions.canAccessVault
          ? "Moneda, modo sin conexión y Bóveda"
          : "Moneda y modo sin conexión",
        description: permissions.canAccessVault
          ? "En Cuenta cambias tu moneda principal y tema. Además trabajas sin internet y cuentas con tu Bóveda de tarjetas cifrada con PIN y huella."
          : "En Cuenta cambias tu moneda principal (23 divisas) y tema. Si pierdes internet, tus cambios se guardan localmente y suben solos cada 5 s.",
        whyTitle: "Repite el tour cuando quieras",
        whyBody:
          "Siempre puedes volver a abrir este recorrido desde Cuenta → Ver tutorial de la app.",
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.16)",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  useEffect(() => {
    if (!visible) {
      setTargetRect(null);
      return;
    }
    setStepIndex(0);
    setDirection(1);
  }, [visible]);

  // Animate card content smoothly on every step change
  useEffect(() => {
    if (!visible) return;
    contentOpacity.setValue(0);
    contentTranslateX.setValue(direction * 22);
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateX, {
        toValue: 0,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, stepIndex, direction, contentOpacity, contentTranslateX]);

  // Animate contour ring entrance + subtle continuous pulse whenever targetRect updates
  useEffect(() => {
    if (!visible || !targetRect) {
      ringOpacity.setValue(0);
      return;
    }

    ringOpacity.setValue(0);
    ringScale.setValue(0.94);

    Animated.parallel([
      Animated.timing(ringOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(ringScale, {
        toValue: 1,
        tension: 120,
        friction: 12,
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(ringScale, {
          toValue: 1.03,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(ringScale, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const delayTimer = setTimeout(() => pulse.start(), 260);
    return () => {
      clearTimeout(delayTimer);
      pulse.stop();
    };
  }, [visible, targetRect, ringOpacity, ringScale]);

  useEffect(() => {
    if (!visible) return;
    const step = steps[stepIndex];
    if (!step) return;

    setTargetRect(null);
    router.navigate(step.route);

    if (!step.targetId) return;

    let cancelled = false;
    const id = step.targetId;

    const tryMeasure = async (attempt: number) => {
      const rect = await measureTourTarget(id);
      if (cancelled) return;
      if (rect) {
        setTargetRect(rect);
      } else if (attempt < 5) {
        setTimeout(() => tryMeasure(attempt + 1), 160);
      }
    };

    const t = setTimeout(() => tryMeasure(0), 210);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [visible, stepIndex, steps, router]);

  if (!visible) return null;

  const { width: screenW, height: screenH } = Dimensions.get("window");
  const current = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const StepIcon = current.Icon;

  const pad = 5;
  const contour = targetRect
    ? {
        x: Math.max(4, targetRect.x - pad),
        y: Math.max(4, targetRect.y - pad),
        width: Math.min(screenW - 8, targetRect.width + pad * 2),
        height: targetRect.height + pad * 2,
      }
    : null;

  const placeCardAtTop = contour ? contour.y + contour.height / 2 > screenH * 0.52 : false;
  const scrimColor = isDark ? "rgba(3, 6, 14, 0.36)" : "rgba(15, 23, 42, 0.2)";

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
    setDirection(1);
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handlePrev = () => {
    if (isFirst) return;
    triggerHaptic();
    setDirection(-1);
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      {/* Subtle uniform backdrop (no harsh square cutout) */}
      <View
        style={[
          styles.uniformScrim,
          { backgroundColor: scrimColor },
        ]}
      />

      {/* Crisp Contour Outline ONLY around the highlighted button */}
      {contour ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.contourOutline,
            {
              top: contour.y,
              left: contour.x,
              width: contour.width,
              height: contour.height,
              borderRadius: current.targetRadius ?? 16,
              borderColor: current.accent,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      ) : null}

      {/* Floating Explanation Card */}
      <View
        style={[
          styles.sheetWrap,
          placeCardAtTop
            ? { top: Math.max(insets.top, 16) + 10 }
            : { bottom: Math.max(insets.bottom, 14) + 10 },
        ]}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.card,
              borderColor: `${current.accent}66`,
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

          {/* Animated step copy */}
          <Animated.View
            style={[
              styles.animatedContent,
              {
                opacity: contentOpacity,
                transform: [{ translateX: contentTranslateX }],
              },
            ]}
          >
            <View style={styles.copyWrap}>
              <Text style={[styles.title, { color: palette.text }]}>{current.title}</Text>
              <Text style={[styles.description, { color: palette.textMuted }]}>
                {current.description}
              </Text>
            </View>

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
              <Text style={[styles.whyTitle, { color: current.accent }]}>{current.whyTitle}</Text>
              <Text style={[styles.whyBody, { color: palette.text }]}>{current.whyBody}</Text>
            </View>
          </Animated.View>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {steps.map((s, idx) => {
              const active = idx === stepIndex;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => {
                    triggerHaptic();
                    setDirection(idx >= stepIndex ? 1 : -1);
                    setStepIndex(idx);
                  }}
                  hitSlop={8}
                  style={[
                    styles.dot,
                    {
                      width: active ? 20 : 6,
                      backgroundColor: active ? current.accent : palette.border,
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Footer Controls */}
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
                <ArrowLeft size={15} color={palette.text} />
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
                {isLast ? "Empezar a usar FinTrack" : "Siguiente"}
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
    zIndex: 60,
  },
  uniformScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  contourOutline: {
    position: "absolute",
    borderWidth: 2.5,
    backgroundColor: "transparent",
  },
  sheetWrap: {
    position: "absolute",
    left: 14,
    right: 14,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1.2,
    padding: 16,
    gap: 11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 16,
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
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 10,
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
  animatedContent: {
    gap: 10,
  },
  copyWrap: {
    gap: 4,
  },
  title: {
    fontSize: 17,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 12.5,
    fontFamily: "Manrope_500Medium",
    lineHeight: 18,
  },
  whyBox: {
    borderRadius: 13,
    borderWidth: 1,
    borderLeftWidth: 3.5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 3,
  },
  whyTitle: {
    fontSize: 11.5,
    fontFamily: "Manrope_800ExtraBold",
  },
  whyBody: {
    fontSize: 12,
    fontFamily: "Manrope_500Medium",
    lineHeight: 17.5,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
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
    gap: 5,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    minHeight: 42,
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
    borderRadius: 13,
    paddingHorizontal: 16,
    minHeight: 42,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontFamily: "Manrope_700Bold",
  },
});
