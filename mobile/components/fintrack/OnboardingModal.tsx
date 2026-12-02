import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import Reanimated, {
  Easing as ReanimatedEasing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, type Href } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  CloudOff,
  FileText,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Tag,
  Target,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  measureTourTarget,
  registerTourControls,
  setActiveTourStep,
  type TourRect,
} from "@/components/fintrack/TourTarget";

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

interface TourStep {
  key: string;
  route: Href;
  targetId?: string;
  targetRadius?: number;
  isModalStep?: boolean;
  showSyncLegend?: boolean;
  interactiveQuestion?: {
    yesLabel: string;
    noLabel: string;
    skipTargetKey: string;
  };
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
  return `fintrack_onboarding_v4_${userId}`;
}

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { palette, isDark } = useApp();
  const { permissions } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [targetRect, setTargetRect] = useState<TourRect | null>(null);

  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentTranslateX = useRef(new Animated.Value(0)).current;

  // UI-thread Reanimated shared values for 100% seamless mirror pulse (zero loop reset glitch)
  const ringOpacity = useSharedValue(0);
  const ringScale = useSharedValue(1);
  const ringAnimatedStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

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
          "Esta tarjeta remarcada muestra tu saldo real (ingresos menos gastos), tu porcentaje de ahorro y accesos rápidos para agregar un gasto o ingreso.",
        whyTitle: "Gráfico de barras interactivo",
        whyBody:
          "Debajo verás tu flujo de los últimos 6 meses: toca cualquier mes para ver sus ingresos, gastos y balance exacto.",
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
        whyTitle: "Ábrelo en tu visor favorito",
        whyBody:
          "Filtra por período o rango personalizado y abre el PDF en Adobe, Drive u otra app, o exporta CSV listo para Excel.",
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
          "Toca este botón arriba a la derecha cada vez que hagas un gasto. En el siguiente paso abriremos el formulario para ver cada campo.",
        whyTitle: "Búsqueda y rango de fechas",
        whyBody:
          "En esta pantalla también puedes buscar gastos por nombre o filtrar por un rango personalizado Desde / Hasta.",
        accent: "#F43F5E",
        accentSoft: "rgba(244, 63, 94, 0.16)",
        Icon: Plus,
      },
      {
        key: "expense-form",
        route: "/(tabs)/expenses" as Href,
        isModalStep: true,
        sectionLabel: "FORMULARIO DE GASTO",
        title: "Cómo llenar un gasto",
        description: "",
        whyTitle: "",
        whyBody: "",
        accent: "#F43F5E",
        accentSoft: "rgba(244, 63, 94, 0.16)",
        Icon: Plus,
      },
      {
        key: "expense-fixed-ask",
        route: "/(tabs)/expenses" as Href,
        targetId: "expense-tabs",
        targetRadius: 15,
        interactiveQuestion: {
          yesLabel: "Sí, ver formulario",
          noLabel: "No por ahora",
          skipTargetKey: "income-add",
        },
        sectionLabel: "GASTOS · FIJOS",
        title: "Ya entramos a Gastos Fijos",
        description:
          "Aquí viven tus pagos repetitivos (alquiler, internet, gimnasio, Netflix o préstamos) para que FinTrack los genere automáticamente en su fecha.",
        whyTitle: "¿Tienes gastos fijos cada mes o quincena?",
        whyBody:
          "Si quieres, abrimos el formulario de Nuevo Fijo ahora mismo y te explico qué significa cada campo (frecuencia, día de cobro y auto-registro).",
        accent: "#8B5CF6",
        accentSoft: "rgba(139, 92, 246, 0.16)",
        Icon: Repeat,
      },
      {
        key: "expense-fixed-form",
        route: "/(tabs)/expenses" as Href,
        isModalStep: true,
        sectionLabel: "FORMULARIO DE GASTO FIJO",
        title: "Cómo programar un gasto fijo",
        description: "",
        whyTitle: "",
        whyBody: "",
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
        title: "Entradas de dinero y salario fijo",
        description:
          "Con este botón registras salarios, proyectos freelance o ventas. Justo debajo tienes también la pestaña Fijos para automatizar tu pago quincenal o mensual.",
        whyTitle: "Todo suma a tu balance",
        whyBody:
          "Al programar tu salario en Fijos (15 y fin de mes, cada 15 días o mensual), FinTrack lo agrega solo al llegar la fecha.",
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
        title: "Define objetivos y aporta poco a poco",
        description:
          "Con este botón creas metas concretas (fondo de emergencia, viaje, equipo). En el siguiente paso abriremos el formulario de metas.",
        whyTitle: "Aportes conectados",
        whyBody:
          "Cada aporte parcial actualiza tu barra de avance y queda registrado automáticamente en tus movimientos.",
        accent: "#F59E0B",
        accentSoft: "rgba(245, 158, 11, 0.16)",
        Icon: Target,
      },
      {
        key: "goal-form",
        route: "/(tabs)/goals" as Href,
        isModalStep: true,
        sectionLabel: "FORMULARIO DE META",
        title: "Cómo crear una meta",
        description: "",
        whyTitle: "",
        whyBody: "",
        accent: "#F59E0B",
        accentSoft: "rgba(245, 158, 11, 0.16)",
        Icon: Target,
      },
      {
        key: "account-categories",
        route: "/(tabs)/account" as Href,
        targetId: "account-categories",
        targetRadius: 16,
        sectionLabel: "MÁS · CATEGORÍAS",
        title: "Crea tus propias categorías",
        description:
          "En la pestaña Más encuentras todas tus herramientas. Toca esta fila para crear categorías personalizadas de gastos o ingresos eligiendo su color e ícono.",
        whyTitle: "Siempre primero en tus listas",
        whyBody:
          "Tus categorías propias salen primero al registrar movimientos. Si borras una, sus registros anteriores pasan a Otros sin perder historial.",
        accent: "#6366F1",
        accentSoft: "rgba(99, 102, 241, 0.16)",
        Icon: Tag,
      },
      {
        key: "account-offline",
        route: "/(tabs)/account" as Href,
        targetId: "more-sync-badge",
        targetRadius: 15,
        showSyncLegend: true,
        sectionLabel: permissions.canAccessVault ? "MÁS · OFFLINE Y BÓVEDA" : "MÁS · MODO OFFLINE",
        title: "Estado de conexión y sincronización",
        description:
          "El ícono remarcado arriba a la izquierda te muestra siempre si estás en línea o trabajando sin internet. Toca ese ícono en cualquier pantalla para sincronizar al instante.",
        whyTitle: "Qué significa cada ícono de nube",
        whyBody: permissions.canAccessVault
          ? "Además en Más cambias tu moneda, tema y entras a tu Bóveda cifrada con PIN y huella."
          : "Además en Más cambias tu moneda principal, tema y puedes repetir este tutorial cuando quieras.",
        accent: "#10B981",
        accentSoft: "rgba(16, 185, 129, 0.16)",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const handleFinish = useCallback(() => {
    triggerHaptic();
    setActiveTourStep(null);
    router.navigate("/(tabs)" as Href);
    onClose();
  }, [onClose, router, triggerHaptic]);

  const handleNext = useCallback(() => {
    triggerHaptic();
    setDirection(1);
    setStepIndex((prev) => {
      if (prev >= steps.length - 1) {
        setTimeout(() => handleFinish(), 0);
        return prev;
      }
      return prev + 1;
    });
  }, [handleFinish, steps.length, triggerHaptic]);

  const handlePrev = useCallback(() => {
    triggerHaptic();
    setDirection(-1);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, [triggerHaptic]);

  const jumpToKey = useCallback(
    (key: string) => {
      const idx = steps.findIndex((s) => s.key === key);
      if (idx >= 0) {
        triggerHaptic();
        setDirection(idx >= stepIndex ? 1 : -1);
        setStepIndex(idx);
      }
    },
    [stepIndex, steps, triggerHaptic]
  );

  useEffect(() => {
    if (!visible) {
      setTargetRect(null);
      setActiveTourStep(null);
      registerTourControls(null);
      return;
    }
    setStepIndex(0);
    setDirection(1);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    registerTourControls({
      next: handleNext,
      prev: handlePrev,
      finish: handleFinish,
    });
    return () => registerTourControls(null);
  }, [visible, handleNext, handlePrev, handleFinish]);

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

  // Seamless UI-thread mirror pulse via Reanimated (reverse=true -> zero restart jump)
  useEffect(() => {
    cancelAnimation(ringOpacity);
    cancelAnimation(ringScale);

    if (!visible || !targetRect) {
      ringOpacity.value = 0;
      ringScale.value = 1;
      return;
    }

    ringOpacity.value = 0;
    ringScale.value = 1;
    ringOpacity.value = withTiming(1, {
      duration: 240,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
    ringScale.value = withRepeat(
      withTiming(1.025, {
        duration: 1050,
        easing: ReanimatedEasing.inOut(ReanimatedEasing.sin),
      }),
      -1,
      true
    );

    return () => {
      cancelAnimation(ringOpacity);
      cancelAnimation(ringScale);
    };
  }, [visible, targetRect, ringOpacity, ringScale]);

  useEffect(() => {
    if (!visible) return;
    const step = steps[stepIndex];
    if (!step) return;

    setTargetRect(null);
    router.navigate(step.route);
    setActiveTourStep(step.key);

    if (!step.targetId || step.isModalStep) return;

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

    const t = setTimeout(() => tryMeasure(0), 220);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [visible, stepIndex, steps, router]);

  if (!visible) return null;

  const current = steps[stepIndex] ?? steps[0];
  // While a native form Modal is open for a form-guide step, let the Modal render TourGuideBanner
  if (current.isModalStep) return null;

  const { width: screenW, height: screenH } = Dimensions.get("window");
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

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      <View style={[styles.uniformScrim, { backgroundColor: scrimColor }]} />

      {contour ? (
        <Reanimated.View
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
            },
            ringAnimatedStyle,
          ]}
        />
      ) : null}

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
              {current.showSyncLegend ? (
                <View style={styles.syncLegendList}>
                  <View style={styles.syncLegendRow}>
                    <View style={[styles.syncLegendBadge, { backgroundColor: palette.income }]}>
                      <Cloud size={11} color="#FFFFFF" strokeWidth={2.6} />
                    </View>
                    <Text style={[styles.syncLegendText, { color: palette.text }]}>
                      <Text style={styles.syncLegendBold}>En línea: </Text>
                      Conectado y todo sincronizado.
                    </Text>
                  </View>
                  <View style={styles.syncLegendRow}>
                    <View style={[styles.syncLegendBadge, { backgroundColor: palette.warning }]}>
                      <CloudOff size={11} color="#090D16" strokeWidth={2.6} />
                    </View>
                    <Text style={[styles.syncLegendText, { color: palette.text }]}>
                      <Text style={styles.syncLegendBold}>Sin conexión / pendientes: </Text>
                      Guarda local y reintenta cada 5 s.
                    </Text>
                  </View>
                  <View style={styles.syncLegendRow}>
                    <View style={[styles.syncLegendBadge, { backgroundColor: palette.accentBar }]}>
                      <RefreshCw size={11} color="#FFFFFF" strokeWidth={2.6} />
                    </View>
                    <Text style={[styles.syncLegendText, { color: palette.text }]}>
                      <Text style={styles.syncLegendBold}>Sincronizando: </Text>
                      Subiendo tus cambios automáticamente.
                    </Text>
                  </View>
                </View>
              ) : null}
              <Text style={[styles.whyBody, { color: palette.textMuted }]}>{current.whyBody}</Text>
            </View>
          </Animated.View>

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
                      width: active ? 18 : 6,
                      backgroundColor: active ? current.accent : palette.border,
                    },
                  ]}
                />
              );
            })}
          </View>

          {current.interactiveQuestion ? (
            <View style={styles.footerRow}>
              <Pressable
                onPress={() => jumpToKey(current.interactiveQuestion!.skipTargetKey)}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: palette.text }]}>
                  {current.interactiveQuestion.noLabel}
                </Text>
              </Pressable>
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
                <Text style={styles.primaryBtnText}>{current.interactiveQuestion.yesLabel}</Text>
                <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            </View>
          ) : (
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
          )}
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
  syncLegendList: {
    gap: 7,
    marginVertical: 4,
  },
  syncLegendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  syncLegendBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  syncLegendText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: "Manrope_500Medium",
    lineHeight: 16,
  },
  syncLegendBold: {
    fontFamily: "Manrope_700Bold",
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
