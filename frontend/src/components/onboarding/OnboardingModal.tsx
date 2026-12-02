"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

interface OnboardingStep {
  key: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  accentBg: string;
  accentSoft: string;
  accentText: string;
  accentRing: string;
  Icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}

export function getOnboardingStorageKey(userId: string): string {
  return `fintrack_onboarding_v1_${userId}`;
}

export function OnboardingModal({ open, onClose }: OnboardingModalProps) {
  const { permissions } = useAuth();
  const prefersReduced = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      setDirection(1);
    }
  }, [open]);

  const steps = useMemo<OnboardingStep[]>(
    () => [
      {
        key: "summary",
        badge: "RESUMEN",
        title: "Tu salud financiera de un vistazo",
        description:
          "Visualiza tu balance neto, tasa de ahorro, ingresos y gastos del período junto con gráficos de dona, barras y tendencia mensual.",
        highlights: [
          "Cambia el filtro de mes o consulta todo tu historial al instante.",
          "Revisa tu actividad reciente y el progreso rápido de tus metas.",
        ],
        accentBg: "bg-blue-600 hover:bg-blue-500",
        accentSoft: "bg-blue-500/12",
        accentText: "text-blue-500 dark:text-blue-400",
        accentRing: "border-blue-500/25",
        Icon: LayoutDashboard,
      },
      {
        key: "transactions",
        badge: "GASTOS E INGRESOS",
        title: "Registra movimientos en segundos",
        description:
          "Anota gastos e ingresos con categoría, método de pago y fecha. Filtra por período o busca cualquier registro al vuelo.",
        highlights: [
          "Edita o elimina cualquier movimiento con un clic desde su detalle.",
          "Personaliza tus propias categorías con color e ícono.",
        ],
        accentBg: "bg-rose-600 hover:bg-rose-500",
        accentSoft: "bg-rose-500/12",
        accentText: "text-rose-500 dark:text-rose-400",
        accentRing: "border-rose-500/25",
        Icon: ArrowUpDown,
      },
      {
        key: "recurring",
        badge: "MOVIMIENTOS FIJOS",
        title: "Automatiza pagos y cobros recurrentes",
        description:
          "Configura alquiler, suscripciones, servicios o salario en la sección de recurrentes dentro de Gastos e Ingresos.",
        highlights: [
          "Soporta frecuencias semanal, quincenal, mensual y anual.",
          "Se registran solos al llegar su fecha sin tener que escribirlos de nuevo.",
        ],
        accentBg: "bg-violet-600 hover:bg-violet-500",
        accentSoft: "bg-violet-500/12",
        accentText: "text-violet-500 dark:text-violet-400",
        accentRing: "border-violet-500/25",
        Icon: Repeat,
      },
      {
        key: "goals",
        badge: "METAS DE AHORRO",
        title: "Convierte objetivos en avances medibles",
        description:
          "Define metas con monto objetivo y fecha límite, y registra aportes parciales para ver tu progreso real en cada paso.",
        highlights: [
          "Cada aporte actualiza automáticamente el porcentaje avanzado.",
          "Visualiza tus metas activas directamente desde el Resumen.",
        ],
        accentBg: "bg-amber-600 hover:bg-amber-500",
        accentSoft: "bg-amber-500/12",
        accentText: "text-amber-500 dark:text-amber-400",
        accentRing: "border-amber-500/25",
        Icon: Target,
      },
      {
        key: "reports",
        badge: "REPORTES",
        title: "Estados de cuenta en PDF y CSV",
        description:
          "Genera reportes ejecutivos listos para imprimir o guardar en PDF, o descárgalos en CSV para analizarlos en Excel.",
        highlights: [
          "Incluye resumen financiero, movimientos detallados y sección de metas.",
          "Filtra por rango de fechas o tipo antes de exportar.",
        ],
        accentBg: "bg-cyan-600 hover:bg-cyan-500",
        accentSoft: "bg-cyan-500/12",
        accentText: "text-cyan-500 dark:text-cyan-400",
        accentRing: "border-cyan-500/25",
        Icon: FileText,
      },
      {
        key: "sync",
        badge: permissions.canAccessVault ? "SINCRONIZACIÓN Y BÓVEDA" : "SINCRONIZACIÓN",
        title: permissions.canAccessVault
          ? "Sincronizado en tiempo real y Bóveda cifrada"
          : "Tus datos siempre sincronizados",
        description: permissions.canAccessVault
          ? "Tus finanzas se mantienen al día entre web y móvil. Tu Bóveda cifra tus tarjetas en tu dispositivo usando tu PIN personal."
          : "Toda tu información se sincroniza de forma segura entre la versión web y la app móvil con aislamiento por cuenta.",
        highlights: permissions.canAccessVault
          ? [
              "Las tarjetas se cifran con AES-256-GCM antes de salir del navegador.",
              "Puedes volver a abrir este tutorial cuando quieras desde Configuración.",
            ]
          : [
              "Cambia tema claro/oscuro y moneda principal desde Configuración.",
              "Puedes volver a abrir este tutorial cuando quieras desde Configuración.",
            ],
        accentBg: "bg-emerald-600 hover:bg-emerald-500",
        accentSoft: "bg-emerald-500/12",
        accentText: "text-emerald-500 dark:text-emerald-400",
        accentRing: "border-emerald-500/25",
        Icon: permissions.canAccessVault ? ShieldCheck : Cloud,
      },
    ],
    [permissions.canAccessVault]
  );

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const current = steps[stepIndex] ?? steps[0];
  const StepIcon = current.Icon;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") {
        if (isLast) onClose();
        else {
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
  }, [open, isFirst, isLast, onClose, steps.length]);

  const handleNext = () => {
    if (isLast) {
      onClose();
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tutorial de FinTrack"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-3xl bg-card border border-border/80 shadow-2xl p-6 space-y-5 overflow-hidden"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider ${current.accentSoft} ${current.accentText}`}
              >
                {stepIndex + 1} / {steps.length} · {current.badge}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer px-2 py-1 rounded-lg"
              >
                <span>Saltar</span>
                <X size={14} />
              </button>
            </div>

            {/* Animated slide content */}
            <div className="min-h-[268px] flex flex-col justify-center">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={current.key}
                  custom={direction}
                  initial={prefersReduced ? false : { opacity: 0, x: direction * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: direction * -24 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div className="flex justify-center pt-1">
                    <div
                      className={`w-20 h-20 rounded-3xl border ${current.accentSoft} ${current.accentRing} flex items-center justify-center`}
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl ${current.accentBg.split(" ")[0]} flex items-center justify-center shadow-md`}
                      >
                        <StepIcon size={28} className="text-white" strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>

                  <div className="text-center space-y-2 px-1">
                    <h2 className="text-xl font-black tracking-tight text-foreground">
                      {current.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {current.description}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-secondary/50 border border-border/60 p-3.5 space-y-2.5">
                    {current.highlights.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${current.accentBg.split(" ")[0]}`}
                        />
                        <p className="text-xs font-medium text-foreground/90 leading-relaxed">
                          {item}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Dots */}
            <div className="flex items-center justify-center gap-1.5">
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
            <div className="flex items-center justify-between gap-2.5 pt-1">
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
                <span>{isLast ? "Empezar" : "Siguiente"}</span>
                {isLast ? <Check size={16} strokeWidth={2.5} /> : <ArrowRight size={16} />}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
