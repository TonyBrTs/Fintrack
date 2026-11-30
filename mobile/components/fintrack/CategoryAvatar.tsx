import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";
import {
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  Music,
  PawPrint,
  PiggyBank,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  Target,
  TrendingUp,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react-native";
import { getCategoryHex } from "@/constants/theme";
import type { Category } from "@/types";

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export const CATEGORY_ICON_MAP: Record<string, IconComponent> = {
  utensils: Utensils,
  "shopping-cart": ShoppingCart,
  coffee: Coffee,
  car: Car,
  bus: Bus,
  fuel: Fuel,
  zap: Zap,
  wifi: Wifi,
  home: Home,
  film: Film,
  "gamepad-2": Gamepad2,
  music: Music,
  "heart-pulse": HeartPulse,
  dumbbell: Dumbbell,
  target: Target,
  "piggy-bank": PiggyBank,
  briefcase: Briefcase,
  laptop: Laptop,
  "trending-up": TrendingUp,
  gift: Gift,
  coins: Coins,
  banknote: Banknote,
  "shopping-bag": ShoppingBag,
  shirt: Shirt,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  plane: Plane,
  "paw-print": PawPrint,
  smartphone: Smartphone,
  "credit-card": CreditCard,
  wrench: Wrench,
  receipt: Receipt,
  "more-horizontal": MoreHorizontal,
  tag: Tag,
};

export const CATEGORY_ICON_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "utensils", label: "Comida" },
  { key: "shopping-cart", label: "Super" },
  { key: "coffee", label: "Café" },
  { key: "car", label: "Auto" },
  { key: "fuel", label: "Gasolina" },
  { key: "home", label: "Hogar" },
  { key: "zap", label: "Servicios" },
  { key: "wifi", label: "Internet" },
  { key: "film", label: "Ocio" },
  { key: "gamepad-2", label: "Juegos" },
  { key: "heart-pulse", label: "Salud" },
  { key: "dumbbell", label: "Gym" },
  { key: "shopping-bag", label: "Compras" },
  { key: "shirt", label: "Ropa" },
  { key: "graduation-cap", label: "Estudio" },
  { key: "plane", label: "Viajes" },
  { key: "paw-print", label: "Mascotas" },
  { key: "smartphone", label: "Tech" },
  { key: "briefcase", label: "Trabajo" },
  { key: "laptop", label: "Freelance" },
  { key: "trending-up", label: "Inversión" },
  { key: "banknote", label: "Efectivo" },
  { key: "gift", label: "Regalo" },
  { key: "target", label: "Metas" },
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

export function resolveCategoryIconKey(
  categoryName?: string | null,
  categories?: Array<Pick<Category, "name" | "icon">> | Category[],
  explicitIcon?: string
): string {
  if (explicitIcon && CATEGORY_ICON_MAP[explicitIcon]) {
    return explicitIcon;
  }

  const normalized = categoryName?.trim().toLowerCase() || "";
  if (normalized && Array.isArray(categories)) {
    const matched = categories.find((c) => c.name.trim().toLowerCase() === normalized);
    if (matched?.icon && matched.icon !== "tag" && CATEGORY_ICON_MAP[matched.icon]) {
      return matched.icon;
    }
  }

  if (normalized) {
    for (const [regex, key] of KEYWORD_ICON_RULES) {
      if (regex.test(normalized)) return key;
    }
  }

  return "tag";
}

interface CategoryAvatarProps {
  category?: string | null;
  categories?: Category[];
  colorOverride?: string;
  explicitIcon?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: { box: 30, radius: 10, icon: 14 },
  md: { box: 38, radius: 12, icon: 17 },
  lg: { box: 44, radius: 14, icon: 20 },
};

export function CategoryAvatar({
  category,
  categories,
  colorOverride,
  explicitIcon,
  size = "md",
}: CategoryAvatarProps) {
  const hex = getCategoryHex(colorOverride || category, categories);
  const iconKey = resolveCategoryIconKey(category, categories, explicitIcon);
  const Icon = CATEGORY_ICON_MAP[iconKey] ?? Tag;
  const dims = SIZE_MAP[size];

  return (
    <View
      style={[
        styles.box,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: dims.radius,
          backgroundColor: `${hex}22`,
          borderColor: `${hex}44`,
        },
      ]}
    >
      <Icon size={dims.icon} color={hex} strokeWidth={2.2} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
