"use client";

import { useId, type CSSProperties } from "react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { cn } from "@/lib/utils";
import styles from "./PageLoadingState.module.css";

interface PageLoadingStateProps {
  message?: string;
  className?: string;
  fullscreen?: boolean;
}

/* ───────────────────────── Geometría del gráfico ─────────────────────────
   viewBox 148 x 72 · línea base en y = 62 · 7 barras de 10px con paso de 20px.
   La tendencia pasa por encima del centro de cada barra (x + 5, top - 6). */
const BASELINE = 62;

const BARS = [
  { x: 14, h: 14, tone: "blue" },
  { x: 34, h: 22, tone: "blue" },
  { x: 54, h: 18, tone: "blue" },
  { x: 74, h: 30, tone: "sky" },
  { x: 94, h: 26, tone: "emerald" },
  { x: 114, h: 38, tone: "emerald" },
  { x: 134, h: 46, tone: "emerald" },
] as const;

// Clases completas como strings literales para que Tailwind las detecte.
const TONES = {
  blue: "fill-blue-600/20 stroke-blue-600 dark:fill-blue-400/20 dark:stroke-blue-400",
  sky: "fill-sky-500/20 stroke-sky-500 dark:fill-sky-400/20 dark:stroke-sky-400",
  emerald:
    "fill-emerald-500/25 stroke-emerald-600 dark:fill-emerald-400/25 dark:stroke-emerald-400",
} as const;

// Curva suave que pasa por la cima de cada barra.
const TREND =
  "M19 42 C29 42 29 34 39 34 C49 34 49 38 59 38 C69 38 69 26 79 26 C89 26 89 30 99 30 C109 30 109 18 119 18 C129 18 129 10 139 10";
const AREA = `${TREND} L139 ${BASELINE} L19 ${BASELINE} Z`;
const PEAK = { x: 139, y: 10 };

const SPARKS = [
  { dx: -9, dy: -8 },
  { dx: 3, dy: -12 },
  { dx: 10, dy: -5 },
] as const;

export function PageLoadingState({
  message = "Cargando",
  className,
  fullscreen = false,
}: PageLoadingStateProps) {
  const gradId = `area-${useId().replace(/:/g, "")}`;
  // Los puntos suspensivos se animan aparte; el lector de pantalla lee el texto limpio.
  const label = message.replace(/[.…\s]+$/, "");

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center px-4 py-16 text-center",
        fullscreen ? "fixed inset-0 z-50 bg-background" : "min-h-[60dvh]",
        className
      )}
    >
      <div
        className={cn(
          styles.stage,
          "flex flex-col items-center gap-6 rounded-3xl border border-border/70 bg-card/90 px-10 pb-7 pt-8 shadow-lg shadow-slate-950/5 dark:shadow-black/30"
        )}
      >
        {/* Emblema: anillo degradado que orbita alrededor del logo */}
        <div
          aria-hidden="true"
          className={cn(
            styles.logoHalo,
            "flex h-16 w-16 items-center justify-center rounded-full border border-border/70 bg-background shadow-xs"
          )}
        >
          <BrandLogo size={36} priority={fullscreen} />
        </div>

        {/* Gráfico: barras que respiran + área + tendencia + destello en la cima */}
        <svg
          aria-hidden="true"
          viewBox="0 0 148 72"
          width={148}
          height={72}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="currentColor"
                stopOpacity="0.32"
                className="text-emerald-500 dark:text-emerald-400"
              />
              <stop
                offset="100%"
                stopColor="currentColor"
                stopOpacity="0"
                className="text-emerald-500 dark:text-emerald-400"
              />
            </linearGradient>
          </defs>

          {/* Guías horizontales muy tenues */}
          {[22, 42].map((y) => (
            <line
              key={y}
              x1="6"
              x2="142"
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeWidth="1"
              strokeDasharray="2 5"
              strokeLinecap="round"
              className="text-muted-foreground"
            />
          ))}

          {/* Línea base */}
          <line
            x1="6"
            x2="142"
            y1={BASELINE}
            y2={BASELINE}
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-muted-foreground"
          />

          {/* Barras */}
          {BARS.map((b, i) => (
            <rect
              key={b.x}
              x={b.x}
              y={BASELINE - b.h}
              width={10}
              height={b.h}
              rx={3}
              strokeWidth={1.5}
              className={cn(styles.bar, TONES[b.tone])}
              style={{ "--i": i } as CSSProperties}
            />
          ))}

          {/* Área bajo la tendencia, se revela de izquierda a derecha */}
          <path d={AREA} fill={`url(#${gradId})`} className={styles.area} />

          {/* Tendencia que se dibuja sola */}
          <path
            d={TREND}
            pathLength={100}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(styles.trendLine, "stroke-emerald-600 dark:stroke-emerald-400")}
          />

          {/* Cometa que viaja por la curva al ritmo del trazo */}
          <g className={styles.traveler} style={{ offsetPath: `path("${TREND}")` }}>
            <circle r={6} className="fill-emerald-500/25 dark:fill-emerald-400/25" />
            <circle r={2.6} className="fill-white" />
          </g>

          {/* Cima: anillo de pulso, nodo y chispas */}
          <circle
            cx={PEAK.x}
            cy={PEAK.y}
            r={4}
            className={cn(styles.trendRing, "fill-emerald-500/40 dark:fill-emerald-400/40")}
          />
          {SPARKS.map((s, i) => (
            <circle
              key={i}
              cx={PEAK.x}
              cy={PEAK.y}
              r={1.4}
              className={cn(styles.spark, "fill-emerald-500 dark:fill-emerald-300")}
              style={{ "--dx": `${s.dx}px`, "--dy": `${s.dy}px` } as CSSProperties}
            />
          ))}
          <circle
            cx={PEAK.x}
            cy={PEAK.y}
            r={3}
            strokeWidth={1.75}
            className={cn(
              styles.trendNode,
              "fill-emerald-500 stroke-card dark:fill-emerald-400"
            )}
          />
        </svg>

        {/* Mensaje con puntos animados */}
        <span className="text-xs font-semibold tracking-wide text-muted-foreground">
          {label}
          <span aria-hidden="true" className={styles.dots}>
            <i>.</i>
            <i>.</i>
            <i>.</i>
          </span>
        </span>
      </div>
    </div>
  );
}
