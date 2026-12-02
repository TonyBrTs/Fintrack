"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

interface TourStep {
  key: string;
  route: string;
  sectionLabel: string;
  title: string;
  description: string;
  whyTitle: string;
  whyBody: string;
  accentBg: string;
  accentSoft: string;
  accentText: string;
  accentBorder: string;
  Icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}

export function getOnboardingStorageKey(userId: string): string {
  return `fintrack_onboarding_v2_${userId}`;
}

export function OnboardingModal({ open, onClose }: OnboardingModalProps) {
  const { permissions } = useAuth();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const steps = useMemo<TourStep[]>(
    () => [
      {
        key: "summary",
        route: "/",
        sectionLabel: "RESUMEN",
        title: "Tu centro de control financiero",
        description:
          "Aquí ves tu balance neto (ingresos menos gastos), tasa de ahorro, gráficos de dona, barras y tendencia mensual, además de tu actividad reciente.",
        whyTitle: "¿Cómo sacarle provecho?",
        whyBody:
          "Usa el selector de mes arriba a la derecha para comparar períodos y detectar rápido en qué categorías se va tu dinero.",
        accentBg: "bg-blue-600 hover:bg-blue-500",
        accentSoft: "bg-blue-500/12",
        accentText: "text-blue-500 dark:text-blue-400",
        accentBorder: "border-l-blue-500",
        Icon: LayoutDashboard,
      },
      {
        key: "expenses",
        route: "/expenses",
        sectionLabel: "GASTOS",
        title: "Gastos diarios y Gastos Fijos",
        description:
          "Registra cada gasto con categoría, método de pago y fecha. También puedes filtrar por período o buscar cualquier movimiento al instante.",
        whyTitle: "¿Por qué existen los Gastos Fijos?",
        whyBody:
          "Alquiler, internet, gimnasio o suscripciones se repiten siempre. Los creas una sola vez en Gastos Fijos y FinTrack genera el gasto automáticamente cuando llega la fecha.",
        accentBg: "bg-rose-600 hover:bg-rose-500",
        accentSoft: "bg-rose-500/12",
        accentText: "text-rose-500 dark:text-rose-400",
        accentBorder: "border-l-rose-500",
        Icon: ArrowUpRight,
      },
      {
        key: "incomes",
        route: "/incomes",
        sectionLabel: "INGRESOS",
        title: "Entradas de dinero e Ingresos Fijos",
        description:
          "Lleva control de salarios, proyectos freelance, inversiones o bonos y visualiza cuánto entra en cada período.",
        whyTitle: "Automatiza tu salario",
        whyBody:
          "Con Ingresos Fijos puedes programar pagos semanales, quincenales (15 y fin de mes o cada 15 días) o mensuales para que se sumen solos al balance.",
        accentBg: "bg-emerald-600 hover:bg-emerald-500",
        accentSoft: "bg-emerald-500/12",
        accentText: "text-emerald-500 dark:text-emerald-400",
        accentBorder: "border-l-emerald-500",
        Icon: ArrowDownLeft,
      },
      {
        key: "goals",
        route: "/goals",
        sectionLabel: "METAS",
        title: "Metas de ahorro con aportes reales",
        description:
          "Define objetivos concretos (fondo de emergencia, viaje, equipo) con monto meta y fecha límite para seguir tu progreso real.",
        whyTitle: "¿Cómo funcionan los aportes?",
        whyBody:
          "Cada vez que haces un aporte parcial a una meta, FinTrack actualiza el porcentaje avanzado y lo refleja automáticamente en tus movimientos.",
        accentBg: "bg-amber-600 hover:bg-amber-500",
        accentSoft: "bg-amber-500/12",
        accentText: "text-amber-500 dark:text-amber-400",
        accentBorder: "border-l-amber-500",
        Icon: Target,
      },
      {
        key: "categories",
        route: "/expenses",
        sectionLabel: "CATEGORÍAS PERSONALIZADAS",
        title: "Crea tus propias categorías",
        description:
          "Desde Gastos o Ingresos abre el gestor de categorías para crear las que necesites (Mascotas, Café, Gimnasio...) con su propio color e ícono.",
        whyTitle: "Historial siempre protegido",
        whyBody:
          "Tus categorías personalizadas aparecen disponibles al registrar movimientos, y si eliminas alguna, sus registros previos se reasignan a Otros sin perder datos.",
        accentBg: "bg-violet-600 hover:bg-violet-500",
        accentSoft: "bg-violet-500/12",
        accentText: "text-violet-500 dark:text-violet-400",
        accentBorder: "border-l-violet-500",
        Icon: Tag,
      },
      {
        key: "reports",
        route: "/reports",
        sectionLabel: "REPORTES",
        title: "Estados de cuenta en PDF y CSV",
        description:
          "Aquí generas estados de cuenta ejecutivos con resumen financiero, desglose de gastos e ingresos y sección de metas.",
        whyTitle: "Listos para imprimir o analizar",
        whyBody:
          "Filtra por rango de fechas o tipo de movimiento y descarga tu reporte en PDF formal o en CSV compatible con Excel.",
        accentBg: "bg-cyan-600 hover:bg-cyan-500",
        accentSoft: "bg-cyan-500/12",
        accentText: "text-cyan-500 dark:text-cyan-400",
        accentBorder: "border-l-cyan-500",
        Icon: FileText,
      },
      {
        key: "settings",
        route: "/",
        sectionLabel: permissions.canAccessVault ? "AJUSTES Y BÓVEDA" : "AJUSTES Y SINCRONIZACIÓN",
        title: permissions.canAccessVault
          ? "Moneda, tema, sincronización y Bóveda"
          : "Moneda, tema y sincronización",
        description: permissions.canAccessVault
          ? "Desde el menú de Configuración cambias tu moneda principal, idioma y tema. Además tienes tu Bóveda cifrada con PIN en el navegador."
          : "Desde el menú de Configuración cambias tu moneda principal, idioma y tema claro u oscuro. Todo se sincroniza entre web y móvil.",
        whyTitle: "Repite esta guía cuando quieras",
        whyBody:
          "Si alguna vez necesitas repasar alguna sección, abre Configuración → Ver tutorial de la app para volver a hacer este recorrido.",
        accentBg: "bg-emerald-600 hover:bg-emerald-500",
        accentSoft: "bg-emerald-500/12",
        accentText: "text-emerald-500 dark:text-emerald-400",
        accentBorder: "border-l-emerald-500",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    setDirection(1);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const step = steps[stepIndex];
    if (step) {
      router.push(step.route);
    }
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-4 sm:p-6 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Recorrido guiado de FinTrack"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg rounded-3xl bg-card/95 backdrop-blur-xl border border-border/90 shadow-2xl p-5 sm:p-6 space-y-4 overflow-hidden"
          >
            {/* Top bar */}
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

            {/* Animated slide content */}
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={current.key}
                custom={direction}
                initial={prefersReduced ? false : { opacity: 0, x: direction * 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: direction * -22 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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

                <div
                  className={`rounded-2xl bg-secondary/55 border border-border/60 border-l-4 ${current.accentBorder} px-3.5 py-3 space-y-1`}
                >
                  <div className="flex items-center gap-1.5">
                    {(current.key === "expenses" || current.key === "incomes") && (
                      <Repeat size={13} className={current.accentText} strokeWidth={2.4} />
                    )}
                    <p className={`text-xs font-extrabold ${current.accentText}`}>
                      {current.whyTitle}
                    </p>
                  </div>
                  <p className="text-xs text-foreground/90 leading-relaxed">{current.whyBody}</p>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Dots */}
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

            {/* Footer buttons */}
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
                <span>{isLast ? "Empezar a usar FinTrack" : "Siguiente sección"}</span>
                {isLast ? <Check size={16} strokeWidth={2.5} /> : <ArrowRight size={16} />}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
