"use client";

import React from "react";
import {
  CUSTOM_CATEGORY_ICONS,
  TagIcon,
  type CategoryIconComponent,
} from "./customCategoryIcons";
import { cn, getCategoryStyle } from "@/lib/utils";
import type { Category } from "@/types";

export const CATEGORY_ICON_MAP: Record<string, CategoryIconComponent> = CUSTOM_CATEGORY_ICONS;

export const CATEGORY_ICON_OPTIONS: { key: string; label: string; icon: CategoryIconComponent }[] = [
  { key: "utensils", label: "Comida", icon: CUSTOM_CATEGORY_ICONS.utensils },
  { key: "shopping-cart", label: "Super", icon: CUSTOM_CATEGORY_ICONS["shopping-cart"] },
  { key: "coffee", label: "Café", icon: CUSTOM_CATEGORY_ICONS.coffee },
  { key: "car", label: "Auto", icon: CUSTOM_CATEGORY_ICONS.car },
  { key: "fuel", label: "Gasolina", icon: CUSTOM_CATEGORY_ICONS.fuel },
  { key: "home", label: "Hogar", icon: CUSTOM_CATEGORY_ICONS.home },
  { key: "zap", label: "Servicios", icon: CUSTOM_CATEGORY_ICONS.zap },
  { key: "wifi", label: "Internet", icon: CUSTOM_CATEGORY_ICONS.wifi },
  { key: "film", label: "Ocio", icon: CUSTOM_CATEGORY_ICONS.film },
  { key: "gamepad-2", label: "Juegos", icon: CUSTOM_CATEGORY_ICONS["gamepad-2"] },
  { key: "heart-pulse", label: "Salud", icon: CUSTOM_CATEGORY_ICONS["heart-pulse"] },
  { key: "dumbbell", label: "Gym", icon: CUSTOM_CATEGORY_ICONS.dumbbell },
  { key: "shopping-bag", label: "Compras", icon: CUSTOM_CATEGORY_ICONS["shopping-bag"] },
  { key: "shirt", label: "Ropa", icon: CUSTOM_CATEGORY_ICONS.shirt },
  { key: "graduation-cap", label: "Estudio", icon: CUSTOM_CATEGORY_ICONS["graduation-cap"] },
  { key: "plane", label: "Viajes", icon: CUSTOM_CATEGORY_ICONS.plane },
  { key: "paw-print", label: "Mascotas", icon: CUSTOM_CATEGORY_ICONS["paw-print"] },
  { key: "smartphone", label: "Tech", icon: CUSTOM_CATEGORY_ICONS.smartphone },
  { key: "briefcase", label: "Trabajo", icon: CUSTOM_CATEGORY_ICONS.briefcase },
  { key: "laptop", label: "Freelance", icon: CUSTOM_CATEGORY_ICONS.laptop },
  { key: "trending-up", label: "Inversión", icon: CUSTOM_CATEGORY_ICONS["trending-up"] },
  { key: "banknote", label: "Efectivo", icon: CUSTOM_CATEGORY_ICONS.banknote },
  { key: "gift", label: "Regalo", icon: CUSTOM_CATEGORY_ICONS.gift },
  { key: "target", label: "Metas", icon: CUSTOM_CATEGORY_ICONS.target },
];

const KEYWORD_ICON_RULES: Array<[RegExp, string]> = [
  [/aliment|comida|restauran|almuerz|cena|desayun|pizza|hamburg|uber\s*eats/i, "utensils"],
  [/super|mercado|abarrot|despensa|walmart|automercado|masxmenos|pricesmart/i, "shopping-cart"],
  [/caf[eé]|starbucks|panader/i, "coffee"],
  [/gasolin|combustib|di[eé]sel/i, "fuel"],
  [/bus|tren|metro|pasaje/i, "bus"],
  [/transpor|auto|carro|uber|didi|taxi|parqueo|peaje|veh[ií]cul/i, "car"],
  [/alquiler|renta|casa|hogar|hipoteca|condomin|mueble/i, "home"],
  [/internet|wifi|tel[eé]fon|celular|kolbi|claro|liberty/i, "wifi"],
  [/servici|luz|agua|electric|recibo|factura/i, "zap"],
  [/netflix|spotify|disney|cine|entreten|pel[ií]cul|stream/i, "film"],
  [/juego|gaming|steam|xbox|playstation|nintendo/i, "gamepad-2"],
  [/m[uú]sica|concierto/i, "music"],
  [/salud|m[eé]dic|farmac|dentist|hospital|cl[ií]nic|seguro/i, "heart-pulse"],
  [/gym|gimnasio|deporte|fitness|crossfit/i, "dumbbell"],
  [/ropa|zapato|tenis|moda|vestid/i, "shirt"],
  [/compra|amazon|tienda|mall/i, "shopping-bag"],
  [/educa|curso|universid|ucr|coleg|matr[ií]cul/i, "graduation-cap"],
  [/libro|lectura/i, "book-open"],
  [/viaj|vuelo|hotel|vacacion|turismo/i, "plane"],
  [/mascot|perro|gato|veterinar/i, "paw-print"],
  [/tech|tecnolog|software|suscrip|app|icloud|google/i, "smartphone"],
  [/reparac|mantenim|taller|ferreter/i, "wrench"],
  [/tarjeta|cr[eé]dito|pr[eé]stamo|banco/i, "credit-card"],
  [/meta|ahorr|objetiv|fondo/i, "target"],
  [/salari|sueldo|n[oó]mina|quincena|pago|planilla/i, "briefcase"],
  [/freelance|proyecto|consultor|cliente|dise[nñ]o|desarroll/i, "laptop"],
  [/inversi[oó]n|dividendo|inter[eé]s|bolsa|cripto|rendim/i, "trending-up"],
  [/regalo|bono|aguinaldo|premio/i, "gift"],
  [/venta|negocio|comisi[oó]n|efectivo|reembolso/i, "banknote"],
  [/otro/i, "more-horizontal"],
];

/**
 * Resolves the best icon key for a category using:
 * 1. Explicit icon key stored on the user's Category object (if not generic "tag")
 * 2. Smart keyword inference from the category name
 * 3. Clean fallback ("tag")
 */
export function resolveCategoryIconKey(
  categoryName?: string | null,
  categories?: Array<Pick<Category, "name" | "icon">> | Category[],
  explicitIcon?: string
): string {
  if (explicitIcon && CATEGORY_ICON_MAP[explicitIcon]) {
    return explicitIcon;
  }

  const normalized = categoryName?.trim().toLowerCase() || "";

  if (normalized && categories && Array.isArray(categories)) {
    const matched = categories.find((c) => c.name.trim().toLowerCase() === normalized);
    if (matched?.icon && matched.icon !== "tag" && CATEGORY_ICON_MAP[matched.icon]) {
      return matched.icon;
    }
  }

  if (normalized) {
    for (const [pattern, iconKey] of KEYWORD_ICON_RULES) {
      if (pattern.test(normalized)) {
        return iconKey;
      }
    }
  }

  return "tag";
}

interface CategoryIconProps {
  category: string;
  categories?: Array<Pick<Category, "name" | "color" | "icon">> | Category[];
  iconKey?: string;
  size?: number;
  className?: string;
}

export function CategoryIcon({
  category,
  categories,
  iconKey,
  size = 16,
  className,
}: CategoryIconProps) {
  const key = resolveCategoryIconKey(category, categories, iconKey);
  const iconComponent = CATEGORY_ICON_MAP[key] || TagIcon;
  return React.createElement(iconComponent, {
    size,
    "aria-hidden": true,
    className: cn("shrink-0", className),
  });
}

interface CategoryAvatarProps {
  category: string;
  categories?: Array<Pick<Category, "name" | "color" | "icon">> | Category[];
  iconKey?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function CategoryAvatar({
  category,
  categories,
  iconKey,
  size = "md",
  className,
}: CategoryAvatarProps) {
  const style = getCategoryStyle(category, categories);
  const dimensions = {
    sm: "w-8 h-8 rounded-lg",
    md: "w-10 h-10 rounded-xl",
    lg: "w-11 h-11 rounded-2xl",
  }[size];

  const iconSize = {
    sm: 15,
    md: 18,
    lg: 20,
  }[size];

  return (
    <div
      className={cn(
        "flex items-center justify-center shrink-0 border shadow-2xs transition-colors",
        dimensions,
        style.bg,
        style.text,
        style.border,
        className
      )}
    >
      <CategoryIcon category={category} categories={categories} iconKey={iconKey} size={iconSize} />
    </div>
  );
}
