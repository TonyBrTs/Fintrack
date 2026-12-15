"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import {
  BanknoteIcon,
  ReceiptIcon,
  TargetIcon,
  TrendingUpIcon,
} from "@/components/categories/customCategoryIcons";

const QUICK_LINKS = [
  {
    href: "/expenses",
    label: "Gastos",
    icon: ReceiptIcon,
    accent: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
  },
  {
    href: "/incomes",
    label: "Ingresos",
    icon: BanknoteIcon,
    accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    href: "/goals",
    label: "Metas",
    icon: TargetIcon,
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    href: "/reports",
    label: "Reportes",
    icon: TrendingUpIcon,
    accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
  },
];

export default function NotFound() {
  const router = useRouter();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div className="w-full max-w-xl">
        <div className="mb-8 flex justify-center">
          <Link href="/" aria-label="Ir al inicio de FinTrack" className="transition-opacity hover:opacity-85">
            <BrandLogo variant="full" size={30} priority />
          </Link>
        </div>

        <section className="relative overflow-hidden rounded-3xl border border-border bg-card/95 p-7 shadow-xl shadow-slate-950/5 backdrop-blur-sm dark:shadow-black/30 sm:p-10">
          {/* Subtle top accent hairline */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-emerald-500 to-amber-500 opacity-80"
          />

          <div className="flex flex-col items-center text-center">
            {/* Minimal duotone fintech 404 emblem */}
            <div className="relative mb-6 flex items-center justify-center">
              <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-secondary/40 px-5 py-3.5">
                <svg
                  viewBox="0 0 48 48"
                  width={44}
                  height={44}
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="text-blue-600 dark:text-blue-400 shrink-0"
                  aria-hidden
                >
                  <rect
                    x="4"
                    y="6"
                    width="40"
                    height="36"
                    rx="9"
                    fill="currentColor"
                    fillOpacity="0.12"
                  />
                  <rect
                    x="4"
                    y="6"
                    width="40"
                    height="36"
                    rx="9"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M11 31L18.5 23.5L24 28L31 19.5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M31 19.5L36.5 16.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeDasharray="2.5 3.5"
                    opacity="0.55"
                  />
                  <circle cx="37" cy="16" r="2.6" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span className="font-mono text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                  404
                </span>
              </div>
            </div>

            <span className="mb-3 inline-flex items-center rounded-full border border-border bg-secondary/60 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              Ruta no encontrada
            </span>

            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Esta página no aparece en tu balance
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              El enlace puede haber cambiado, sido eliminado o contener un error en la dirección.
            </p>

            {/* Primary & secondary actions */}
            <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <Home className="h-4 w-4" />
                Ir al Dashboard
              </Link>
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-secondary/50 px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver atrás
              </button>
            </div>
          </div>

          {/* Quick navigation shortcuts */}
          <div className="mt-8 border-t border-border/80 pt-6">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Accesos rápidos
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-center gap-2 rounded-xl border border-border/80 bg-background/50 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:border-foreground/25 hover:bg-secondary/60"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg border ${item.accent}`}
                    >
                      <Icon size={14} aria-hidden />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
