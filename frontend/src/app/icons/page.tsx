"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Search } from "lucide-react";
import { CUSTOM_CATEGORY_ICONS } from "@/components/categories/customCategoryIcons";
import { CATEGORY_COLOR_PALETTE, cn } from "@/lib/utils";

const ICON_METADATA: Array<{ key: string; label: string; group: string }> = [
  { key: "utensils", label: "Comida", group: "Lote 1" },
  { key: "shopping-cart", label: "Supermercado", group: "Lote 1" },
  { key: "coffee", label: "Café", group: "Lote 1" },
  { key: "car", label: "Auto", group: "Lote 1" },
  { key: "bus", label: "Transporte público", group: "Lote 1" },
  { key: "fuel", label: "Gasolina", group: "Lote 1" },
  { key: "zap", label: "Servicios", group: "Lote 1" },
  { key: "wifi", label: "Internet", group: "Lote 1" },
  { key: "home", label: "Hogar", group: "Lote 1" },
  { key: "film", label: "Cine y ocio", group: "Lote 2" },
  { key: "gamepad-2", label: "Juegos", group: "Lote 2" },
  { key: "music", label: "Música", group: "Lote 2" },
  { key: "heart-pulse", label: "Salud", group: "Lote 2" },
  { key: "dumbbell", label: "Gimnasio", group: "Lote 2" },
  { key: "target", label: "Metas", group: "Lote 2" },
  { key: "piggy-bank", label: "Ahorro", group: "Lote 2" },
  { key: "briefcase", label: "Trabajo", group: "Lote 2" },
  { key: "laptop", label: "Freelance", group: "Lote 2" },
  { key: "trending-up", label: "Inversión", group: "Lote 3" },
  { key: "gift", label: "Regalo", group: "Lote 3" },
  { key: "coins", label: "Monedas", group: "Lote 3" },
  { key: "banknote", label: "Efectivo", group: "Lote 3" },
  { key: "shopping-bag", label: "Compras", group: "Lote 3" },
  { key: "shirt", label: "Ropa", group: "Lote 3" },
  { key: "graduation-cap", label: "Estudio", group: "Lote 3" },
  { key: "book-open", label: "Libros", group: "Lote 3" },
  { key: "plane", label: "Viajes", group: "Lote 4" },
  { key: "paw-print", label: "Mascotas", group: "Lote 4" },
  { key: "smartphone", label: "Tecnología", group: "Lote 4" },
  { key: "credit-card", label: "Tarjetas", group: "Lote 4" },
  { key: "wrench", label: "Mantenimiento", group: "Lote 4" },
  { key: "receipt", label: "Recibos", group: "Lote 4" },
  { key: "more-horizontal", label: "Otros", group: "Lote 4" },
  { key: "tag", label: "Etiqueta", group: "Lote 4" },
];

const SIZES = [16, 20, 24, 32] as const;
const STROKES = [1.5, 1.75, 2] as const;

export default function IconsShowcasePage() {
  const [query, setQuery] = useState("");
  const [selectedColor, setSelectedColor] = useState<string>("emerald");
  const [iconSize, setIconSize] = useState<number>(24);
  const [strokeWidth, setStrokeWidth] = useState<number>(1.75);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const colorKeys = Object.keys(CATEGORY_COLOR_PALETTE);
  const activeTheme = CATEGORY_COLOR_PALETTE[selectedColor] ?? CATEGORY_COLOR_PALETTE.emerald;

  const filteredIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICON_METADATA;
    return ICON_METADATA.filter(
      (item) =>
        item.key.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query]);

  const handleCopy = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a FinTrack
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">
              Galería de Íconos Personalizados
            </h1>
            <p className="text-sm text-muted-foreground">
              {ICON_METADATA.length} íconos duotono geométricos (`viewBox 24x24`, `currentColor`).
              Haz clic en cualquiera para copiar su clave.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o clave..."
              className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </header>

        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">
              Color
            </span>
            {colorKeys.map((colorKey) => {
              const palette = CATEGORY_COLOR_PALETTE[colorKey];
              const active = selectedColor === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => setSelectedColor(colorKey)}
                  title={colorKey}
                  aria-label={`Color ${colorKey}`}
                  aria-pressed={active}
                  className={cn(
                    "h-7 w-7 rounded-full border transition-transform cursor-pointer flex items-center justify-center",
                    palette.bg,
                    palette.border,
                    active ? "scale-110 ring-2 ring-offset-2 ring-offset-card ring-foreground/40" : "hover:scale-105"
                  )}
                >
                  <span className={cn("h-3 w-3 rounded-full", palette.dot)} />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                Tamaño
              </span>
              {SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setIconSize(size)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    iconSize === size
                      ? "bg-foreground text-background"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  {size}px
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                Trazo
              </span>
              {STROKES.map((stroke) => (
                <button
                  key={stroke}
                  type="button"
                  onClick={() => setStrokeWidth(stroke)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    strokeWidth === stroke
                      ? "bg-foreground text-background"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  {stroke}
                </button>
              ))}
            </div>
          </div>
        </section>

        {filteredIcons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center text-sm text-muted-foreground">
            No se encontraron íconos para &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredIcons.map((item) => {
              const Icon = CUSTOM_CATEGORY_ICONS[item.key];
              if (!Icon) return null;
              const isCopied = copiedKey === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleCopy(item.key)}
                  className="group relative flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-center transition-all hover:border-foreground/30 hover:shadow-sm cursor-pointer"
                >
                  <span className="absolute right-2.5 top-2.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </span>

                  <div
                    className={cn(
                      "flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors",
                      activeTheme.bg,
                      activeTheme.text,
                      activeTheme.border
                    )}
                  >
                    <Icon size={iconSize} strokeWidth={strokeWidth} aria-hidden />
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div className="text-sm font-semibold text-foreground truncate">
                      {item.label}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground truncate">
                      {isCopied ? "¡Copiado!" : item.key}
                    </div>
                  </div>
                </button>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
