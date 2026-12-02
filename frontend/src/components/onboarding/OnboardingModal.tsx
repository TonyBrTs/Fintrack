"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TourStep {
  key: string;
  route: string;
  targetSelector?: string;
  interactiveQuestion?: {
    yesLabel: string;
    noLabel: string;
    skipTargetKey: string;
  };
  fields?: Array<{ label: string; detail: string }>;
  sectionLabel: string;
  title: string;
  description: string;
  whyTitle: string;
  whyBody: string;
  accentHex: string;
  accentBg: string;
  accentSoft: string;
  accentText: string;
  accentBorder: string;
  Icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}

export function getOnboardingStorageKey(userId: string): string {
  return `fintrack_onboarding_v4_${userId}`;
}

export function OnboardingModal({ open, onClose }: OnboardingModalProps) {
  const { permissions } = useAuth();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [spotRect, setSpotRect] = useState<SpotlightRect | null>(null);

  const steps = useMemo<TourStep[]>(
    () => [
      {
        key: "summary-kpis",
        route: "/",
        targetSelector: '[data-tour="web-summary-kpis"]',
        sectionLabel: "RESUMEN · BALANCE",
        title: "Tu balance y salud financiera",
        description:
          "Estas tarjetas remarcadas resumen tu balance real, ingresos, gastos y porcentaje de ahorro del período seleccionado.",
        whyTitle: "Gráficos descriptivos debajo",
        whyBody:
          "Más abajo tienes tu gráfico de barras mensual (con totales anuales y detalle de balance al pasar el cursor) y tu distribución por categorías.",
        accentHex: "#3b82f6",
        accentBg: "bg-blue-600 hover:bg-blue-500",
        accentSoft: "bg-blue-500/15",
        accentText: "text-blue-500 dark:text-blue-400",
        accentBorder: "border-l-blue-500",
        Icon: LayoutDashboard,
      },
      {
        key: "summary-reports",
        route: "/",
        targetSelector: '[data-tour="web-reports-btn"]',
        sectionLabel: "RESUMEN · REPORTES",
        title: "Estados de cuenta en PDF y CSV",
        description:
          "Este botón te lleva directo a Reportes para generar estados de cuenta formales listos para imprimir en PDF o exportar a Excel (CSV).",
        whyTitle: "Filtros a tu medida",
        whyBody:
          "Incluye resumen ejecutivo, detalle de gastos e ingresos y sección de metas; puedes filtrar por fechas o tipo antes de descargarlo.",
        accentHex: "#06b6d4",
        accentBg: "bg-cyan-600 hover:bg-cyan-500",
        accentSoft: "bg-cyan-500/15",
        accentText: "text-cyan-500 dark:text-cyan-400",
        accentBorder: "border-l-cyan-500",
        Icon: FileText,
      },
      {
        key: "expense-add",
        route: "/expenses",
        targetSelector: '[data-tour="web-expense-add"]',
        sectionLabel: "GASTOS · REGISTRAR",
        title: "Botón para anotar gastos diarios",
        description:
          "Usa este botón remarcado para abrir el formulario de registro cada vez que hagas un pago.",
        fields: [
          { label: "Monto y Descripción", detail: "Cuánto gastaste y un nombre corto (ej. Supermercado)." },
          { label: "Categoría y Método", detail: "Agrupa el gasto para los gráficos y marca efectivo/tarjeta." },
          { label: "Fecha", detail: "Elige el día exacto para mantener tus reportes al día." },
        ],
        whyTitle: "Control total de tus salidas",
        whyBody:
          "Puedes buscar gastos al instante, filtrar por mes o rango personalizado y hacer clic en cualquier fila para editarla o eliminarla.",
        accentHex: "#f43f5e",
        accentBg: "bg-rose-600 hover:bg-rose-500",
        accentSoft: "bg-rose-500/15",
        accentText: "text-rose-500 dark:text-rose-400",
        accentBorder: "border-l-rose-500",
        Icon: Plus,
      },
      {
        key: "expense-tabs",
        route: "/expenses",
        targetSelector: '[data-tour="web-expense-tabs"]',
        interactiveQuestion: {
          yesLabel: "Sí, enséñame qué llenar",
          noLabel: "No por ahora",
          skipTargetKey: "expense-categories",
        },
        sectionLabel: "GASTOS · FIJOS",
        title: "Ya entramos a Gastos Fijos",
        description:
          "Aquí viven tus pagos repetitivos (alquiler, internet, gimnasio, suscripciones o préstamos) para que FinTrack los genere automáticamente en su fecha.",
        whyTitle: "¿Tienes pagos fijos cada mes o quincena?",
        whyBody:
          "Si quieres, en el siguiente paso vemos exactamente qué poner en cada campo del formulario de Gasto Fijo.",
        accentHex: "#8b5cf6",
        accentBg: "bg-violet-600 hover:bg-violet-500",
        accentSoft: "bg-violet-500/15",
        accentText: "text-violet-500 dark:text-violet-400",
        accentBorder: "border-l-violet-500",
        Icon: Repeat,
      },
      {
        key: "expense-fixed-fields",
        route: "/expenses",
        targetSelector: '[data-tour="web-expense-add"]',
        sectionLabel: "GASTOS FIJOS · FORMULARIO",
        title: "Qué llenar en Nuevo Gasto Fijo",
        description:
          "Toca el botón remarcado Nuevo Gasto Fijo y completa estos campos una sola vez:",
        fields: [
          { label: "Frecuencia", detail: "Semanal, quincenal (15 y fin de mes o cada 15 días), mensual o anual." },
          { label: "Día y Fecha de inicio", detail: "Qué día se cobra y desde cuándo empieza a correr." },
          { label: "Auto-registrar", detail: "Actívalo para que el gasto se cree solo sin volver a escribirlo." },
        ],
        whyTitle: "Cero olvidos",
        whyBody:
          "Puedes pausar, editar o ejecutar manualmente cualquier gasto fijo cuando quieras.",
        accentHex: "#8b5cf6",
        accentBg: "bg-violet-600 hover:bg-violet-500",
        accentSoft: "bg-violet-500/15",
        accentText: "text-violet-500 dark:text-violet-400",
        accentBorder: "border-l-violet-500",
        Icon: Repeat,
      },
      {
        key: "expense-categories",
        route: "/expenses",
        targetSelector: '[data-tour="web-expense-categories"]',
        sectionLabel: "CATEGORÍAS PERSONALIZADAS",
        title: "Crea tus propias categorías",
        description:
          "Desde este botón abres el gestor de categorías para crear las tuyas (Mascotas, Café, Gimnasio...) eligiendo color e ícono.",
        whyTitle: "Sin perder historial",
        whyBody:
          "Tus categorías personalizadas quedan disponibles en web y móvil. Si eliminas una, sus movimientos anteriores se reasignan a Otros.",
        accentHex: "#6366f1",
        accentBg: "bg-indigo-600 hover:bg-indigo-500",
        accentSoft: "bg-indigo-500/15",
        accentText: "text-indigo-500 dark:text-indigo-400",
        accentBorder: "border-l-indigo-500",
        Icon: Tag,
      },
      {
        key: "income-tabs",
        route: "/incomes",
        targetSelector: '[data-tour="web-income-tabs"]',
        sectionLabel: "INGRESOS · FIJOS",
        title: "Entradas de dinero y salario automático",
        description:
          "Aquí llevas el registro de tus ingresos y, desde la pestaña Ingresos Fijos, automatizas cobros recurrentes como tu salario.",
        whyTitle: "Quincenal o mensual sin esfuerzo",
        whyBody:
          "Soporta pagos días 15 y fin de mes, cada 15 días, semanales o mensuales para que tu balance siempre esté al día.",
        accentHex: "#10b981",
        accentBg: "bg-emerald-600 hover:bg-emerald-500",
        accentSoft: "bg-emerald-500/15",
        accentText: "text-emerald-500 dark:text-emerald-400",
        accentBorder: "border-l-emerald-500",
        Icon: ArrowDownLeft,
      },
      {
        key: "goal-add",
        route: "/goals",
        targetSelector: '[data-tour="web-goal-add"]',
        sectionLabel: "METAS DE AHORRO",
        title: "Define objetivos y haz aportes parciales",
        description:
          "Con este botón creas metas concretas (fondo de emergencia, viaje, equipo) con monto meta y fecha límite.",
        whyTitle: "Progreso real conectado",
        whyBody:
          "Cada aporte parcial actualiza tu barra de avance y se registra automáticamente en tu historial de movimientos.",
        accentHex: "#f59e0b",
        accentBg: "bg-amber-600 hover:bg-amber-500",
        accentSoft: "bg-amber-500/15",
        accentText: "text-amber-500 dark:text-amber-400",
        accentBorder: "border-l-amber-500",
        Icon: Target,
      },
      {
        key: "settings",
        route: "/",
        sectionLabel: permissions.canAccessVault ? "AJUSTES Y BÓVEDA" : "AJUSTES Y SINCRONIZACIÓN",
        title: permissions.canAccessVault
          ? "Moneda, sincronización y Bóveda cifrada"
          : "Moneda, tema y sincronización",
        description: permissions.canAccessVault
          ? "Desde Configuración cambias moneda principal, idioma y tema. Además cuentas con tu Bóveda de tarjetas cifrada en el dispositivo."
          : "Desde Configuración cambias tu moneda principal, idioma y tema claro/oscuro. Todo se mantiene sincronizado entre web y móvil.",
        whyTitle: "Repite este recorrido cuando quieras",
        whyBody:
          "Puedes volver a abrir esta guía en cualquier momento desde Configuración → Ver tutorial de la app.",
        accentHex: "#10b981",
        accentBg: "bg-emerald-600 hover:bg-emerald-500",
        accentSoft: "bg-emerald-500/15",
        accentText: "text-emerald-500 dark:text-emerald-400",
        accentBorder: "border-l-emerald-500",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  useEffect(() => {
    if (!open) {
      setSpotRect(null);
      return;
    }
    setStepIndex(0);
    setDirection(1);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const step = steps[stepIndex];
    if (!step) return;

    setSpotRect(null);
    router.push(step.route);
    window.dispatchEvent(new CustomEvent("fintrack:tour-step", { detail: step.key }));

    if (!step.targetSelector) return;

    let cancelled = false;
    const selector = step.targetSelector;

    const measure = () => {
      const el = document.querySelector(selector);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      setSpotRect({ x: r.left, y: r.top, width: r.width, height: r.height });
      return true;
    };

    let attempt = 0;
    const poll = () => {
      if (cancelled) return;
      if (!measure() && attempt < 8) {
        attempt += 1;
        setTimeout(poll, 160);
      }
    };

    const t = setTimeout(poll, 220);
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);

    return () => {
      cancelled = true;
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, stepIndex, steps, router]);

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const current = steps[stepIndex] ?? steps[0];
  const StepIcon = current.Icon;

  const handleFinish = () => {
    router.push("/");
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        router.push("/");
        onClose();
      } else if (e.key === "ArrowRight") {
        if (isLast) {
          router.push("/");
          onClose();
        } else {
          setDirection(1);
          setStepIndex((p) => Math.min(steps.length - 1, p + 1));
        }
      } else if (e.key === "ArrowLeft" && !isFirst) {
        setDirection(-1);
        setStepIndex((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isFirst, isLast, onClose, router, steps.length]);

  const handleNext = () => {
    if (isLast) {
      handleFinish();
      return;
    }
    setDirection(1);
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handlePrev = () => {
    if (isFirst) return;
    setDirection(-1);
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const pad = 8;
  const hole = spotRect
    ? {
        x: Math.max(4, spotRect.x - pad),
        y: Math.max(4, spotRect.y - pad),
        width: spotRect.width + pad * 2,
        height: spotRect.height + pad * 2,
      }
    : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Recorrido guiado de FinTrack"
        >
          {/* Subtle uniform backdrop (no harsh rectangular cutout) */}
          <div className="fixed inset-0 bg-slate-950/35 transition-opacity duration-200" />

          {/* Smooth animated contour outline ONLY around the highlighted button */}
          {hole && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{
                opacity: 1,
                top: hole.y,
                left: hole.x,
                width: hole.width,
                height: hole.height,
                scale: prefersReduced ? 1 : 1.02,
              }}
              transition={{
                top: { type: "spring", stiffness: 320, damping: 30 },
                left: { type: "spring", stiffness: 320, damping: 30 },
                width: { type: "spring", stiffness: 320, damping: 30 },
                height: { type: "spring", stiffness: 320, damping: 30 },
                opacity: { duration: 0.24 },
                scale: {
                  duration: 1.1,
                  repeat: Infinity,
                  repeatType: "reverse",
                  ease: "easeInOut",
                },
              }}
              className="fixed rounded-2xl pointer-events-none bg-transparent"
              style={{
                border: `2.5px solid ${current.accentHex}`,
                boxShadow: `0 0 0 4px ${current.accentHex}26`,
              }}
            />
          )}

          {/* Floating Explanation Card */}
          <div className="fixed inset-x-0 bottom-0 flex justify-center p-4 sm:p-6 pointer-events-none">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto w-full max-w-lg rounded-3xl bg-card/95 backdrop-blur-xl border border-border/90 shadow-2xl p-5 sm:p-6 space-y-4 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold tracking-wider ${current.accentSoft} ${current.accentText}`}
                >
                  <StepIcon size={13} strokeWidth={2.4} />
                  {stepIndex + 1}/{steps.length} · {current.sectionLabel}
                </span>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer px-2 py-1 rounded-lg"
                >
                  <span>Saltar</span>
                  <X size={14} />
                </button>
              </div>

              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={current.key}
                  custom={direction}
                  initial={prefersReduced ? false : { opacity: 0, x: direction * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: direction * -20 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  <div className="space-y-1.5">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                      {current.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {current.description}
                    </p>
                  </div>

                  {current.fields && current.fields.length > 0 && (
                    <div className="rounded-2xl bg-secondary/45 border border-border/60 px-3.5 py-2.5 space-y-1.5">
                      {current.fields.map((f) => (
                        <div key={f.label} className="flex items-start gap-2 text-xs">
                          <span
                            className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${current.accentBg.split(" ")[0]}`}
                          />
                          <p className="text-muted-foreground leading-relaxed">
                            <span className="font-bold text-foreground">{f.label}: </span>
                            {f.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    className={`rounded-2xl bg-secondary/55 border border-border/60 border-l-4 ${current.accentBorder} px-3.5 py-3 space-y-1`}
                  >
                    <p className={`text-xs font-extrabold ${current.accentText}`}>
                      {current.whyTitle}
                    </p>
                    <p className="text-xs text-foreground/90 leading-relaxed">{current.whyBody}</p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-center gap-1.5 pt-0.5">
                {steps.map((s, idx) => {
                  const active = idx === stepIndex;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      aria-label={`Paso ${idx + 1}`}
                      onClick={() => {
                        setDirection(idx >= stepIndex ? 1 : -1);
                        setStepIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                        active
                          ? `w-6 ${current.accentBg.split(" ")[0]}`
                          : "w-1.5 bg-border hover:bg-muted-foreground/40"
                      }`}
                    />
                  );
                })}
              </div>

              {current.interactiveQuestion ? (
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const targetIdx = steps.findIndex(
                        (s) => s.key === current.interactiveQuestion!.skipTargetKey
                      );
                      if (targetIdx >= 0) {
                        setDirection(1);
                        setStepIndex(targetIdx);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary px-4 min-h-11 text-xs font-bold text-foreground transition-colors cursor-pointer"
                  >
                    <span>{current.interactiveQuestion.noLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-5 min-h-11 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer ${current.accentBg}`}
                  >
                    <span>{current.interactiveQuestion.yesLabel}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
              <div className="flex items-center justify-between gap-2.5">
                {!isFirst ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary px-4 min-h-11 text-xs font-bold text-foreground transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={15} />
                    <span>Atrás</span>
                  </button>
                ) : (
                  <div className="flex-1" />
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-5 min-h-11 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer ${current.accentBg}`}
                >
                  <span>{isLast ? "Empezar a usar FinTrack" : "Siguiente"}</span>
                  {isLast ? <Check size={16} strokeWidth={2.5} /> : <ArrowRight size={16} />}
                </button>
              </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
