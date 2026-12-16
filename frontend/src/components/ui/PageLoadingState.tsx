"use client";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { cn } from "@/lib/utils";
import styles from "./PageLoadingState.module.css";

interface PageLoadingStateProps {
  message?: string;
  className?: string;
  fullscreen?: boolean;
}

export function PageLoadingState({
  message = "Cargando...",
  className,
  fullscreen = false,
}: PageLoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center px-4 py-16 text-center",
        fullscreen ? "fixed inset-0 z-50 bg-background" : "min-h-[60vh]",
        className
      )}
    >
      <div
        className={cn(
          styles.stage,
          "flex flex-col items-center gap-5 rounded-3xl border border-border/70 bg-card/75 px-9 py-7 shadow-lg shadow-slate-950/5 backdrop-blur-sm dark:shadow-black/30"
        )}
      >
        {/* FinTrack Emblem */}
        <div
          aria-hidden="true"
          className={cn(
            styles.logoHalo,
            "flex h-14 w-14 items-center justify-center rounded-2xl border border-border/80 bg-background/80 shadow-xs"
          )}
        >
          <BrandLogo size={38} priority={fullscreen} />
        </div>

        {/* Animated Financial Bars + Rising Trendline */}
        <svg
          aria-hidden="true"
          viewBox="0 0 132 54"
          width={132}
          height={54}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          {/* Baseline */}
          <line
            x1="8"
            y1="48"
            x2="124"
            y2="48"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-muted-foreground"
          />

          {/* Financial bars (duotone fill + crisp top accent) */}
          <rect
            x="14"
            y="30"
            width="12"
            height="16"
            rx="3.5"
            className={cn(styles.bar, styles.bar1, "fill-blue-600/25 stroke-blue-600 dark:fill-blue-400/25 dark:stroke-blue-400")}
            strokeWidth="1.5"
          />
          <rect
            x="37"
            y="22"
            width="12"
            height="24"
            rx="3.5"
            className={cn(styles.bar, styles.bar2, "fill-blue-600/25 stroke-blue-600 dark:fill-blue-400/25 dark:stroke-blue-400")}
            strokeWidth="1.5"
          />
          <rect
            x="60"
            y="26"
            width="12"
            height="20"
            rx="3.5"
            className={cn(styles.bar, styles.bar3, "fill-blue-500/25 stroke-blue-500 dark:fill-sky-400/25 dark:stroke-sky-400")}
            strokeWidth="1.5"
          />
          <rect
            x="83"
            y="16"
            width="12"
            height="30"
            rx="3.5"
            className={cn(styles.bar, styles.bar4, "fill-emerald-500/25 stroke-emerald-600 dark:fill-emerald-400/25 dark:stroke-emerald-400")}
            strokeWidth="1.5"
          />
          <rect
            x="106"
            y="10"
            width="12"
            height="36"
            rx="3.5"
            className={cn(styles.bar, styles.bar5, "fill-emerald-500/30 stroke-emerald-600 dark:fill-emerald-400/30 dark:stroke-emerald-400")}
            strokeWidth="1.5"
          />

          {/* Smooth rising trendline */}
          <path
            d="M20 26 L43 17 L66 21 L89 11 L112 5"
            pathLength={100}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(styles.trendLine, "stroke-emerald-600 dark:stroke-emerald-400")}
          />

          {/* Peak pulse ring + node */}
          <circle
            cx="112"
            cy="5"
            r="4"
            className={cn(styles.trendRing, "fill-emerald-500/40 dark:fill-emerald-400/40")}
          />
          <circle
            cx="112"
            cy="5"
            r="2.75"
            className={cn(styles.trendNode, "fill-emerald-500 stroke-card dark:fill-emerald-400")}
            strokeWidth="1.5"
          />
        </svg>

        {/* Status label */}
        <span className="text-xs font-semibold tracking-wide text-muted-foreground">
          {message}
        </span>
      </div>
    </div>
  );
}
