export interface FinTrackPalette {
  background: string;
  backgroundGradient: [string, string, string];
  card: string;
  cardElevated: string;
  border: string;
  hairline: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accentBar: string;
  accentTrack: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  warning: string;
  warningSoft: string;
  tabBar: string;
  tabActive: string;
  tabInactive: string;
  inputBg: string;
  overlay: string;
}

// Unified with frontend/src/app/globals.css (.dark) & mobile/DESIGN_GUIDE.md
export const darkPalette: FinTrackPalette = {
  background: "#090D16",
  backgroundGradient: ["#101B33", "#090D16", "#070B13"],
  card: "#0F172A",
  cardElevated: "#162038",
  border: "rgba(255, 255, 255, 0.08)",
  hairline: "rgba(255, 255, 255, 0.06)",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  primary: "#3B82F6",
  primaryText: "#FFFFFF",
  primarySoft: "rgba(59, 130, 246, 0.16)",
  accentBar: "#3B82F6",
  accentTrack: "#1E293B",
  income: "#10B981",
  incomeSoft: "rgba(16, 185, 129, 0.14)",
  expense: "#FB7185",
  expenseSoft: "rgba(251, 113, 133, 0.13)",
  warning: "#F59E0B",
  warningSoft: "rgba(245, 158, 11, 0.14)",
  tabBar: "#0B1120",
  tabActive: "#F8FAFC",
  tabInactive: "#64748B",
  inputBg: "#1E293B",
  overlay: "rgba(4, 7, 15, 0.78)",
};

// Unified with frontend/src/app/globals.css (:root) & mobile/DESIGN_GUIDE.md
export const lightPalette: FinTrackPalette = {
  background: "#E8EDF5",
  backgroundGradient: ["#E2EAF6", "#E8EDF5", "#EFF3F9"],
  card: "#FFFFFF",
  cardElevated: "#F1F5F9",
  border: "#D4DDE8",
  hairline: "#E2E8F0",
  text: "#0F172A",
  textMuted: "#64748B",
  primary: "#2563EB",
  primaryText: "#FFFFFF",
  primarySoft: "rgba(37, 99, 235, 0.12)",
  accentBar: "#2563EB",
  accentTrack: "#DDE4ED",
  income: "#10B981",
  incomeSoft: "rgba(16, 185, 129, 0.12)",
  expense: "#F43F5E",
  expenseSoft: "rgba(244, 63, 94, 0.11)",
  warning: "#F59E0B",
  warningSoft: "rgba(245, 158, 11, 0.13)",
  tabBar: "#FFFFFF",
  tabActive: "#0F172A",
  tabInactive: "#64748B",
  inputBg: "#DDE4ED",
  overlay: "rgba(15, 23, 42, 0.55)",
};

export const FONTS = {
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extrabold: "Manrope_800ExtraBold",
} as const;

// Use Manrope with tabular-nums so currency digits stay tight and crisp on Android
export const monoFontFamily: string = FONTS.bold;

export const CATEGORY_HEX: Record<string, string> = {
  emerald: "#10B981",
  blue: "#3B82F6",
  purple: "#8B5CF6",
  amber: "#F59E0B",
  rose: "#F43F5E",
  cyan: "#06B6D4",
  indigo: "#6366F1",
  pink: "#EC4899",
  orange: "#F97316",
  teal: "#14B8A6",
  slate: "#64748B",
};

export const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  alimentación: "emerald",
  alimentacion: "emerald",
  transporte: "blue",
  servicios: "amber",
  entretenimiento: "purple",
  salud: "rose",
  metas: "cyan",
  otros: "slate",
  salario: "emerald",
  freelance: "blue",
  inversiones: "purple",
  regalo: "pink",
};

export function getCategoryHex(
  nameOrColor?: string | null,
  categoryList?: Array<{ name: string; color?: string }>
): string {
  if (!nameOrColor) return CATEGORY_HEX.slate;
  const trimmed = nameOrColor.trim();
  const normalized = trimmed.toLowerCase();

  if (CATEGORY_HEX[normalized]) return CATEGORY_HEX[normalized];

  if (categoryList?.length) {
    const found = categoryList.find((c) => c.name.trim().toLowerCase() === normalized);
    if (found?.color && CATEGORY_HEX[found.color.toLowerCase()]) {
      return CATEGORY_HEX[found.color.toLowerCase()];
    }
  }

  const defaultKey = DEFAULT_CATEGORY_COLORS[normalized];
  if (defaultKey && CATEGORY_HEX[defaultKey]) return CATEGORY_HEX[defaultKey];

  const keys = ["emerald", "blue", "purple", "amber", "rose", "cyan", "indigo", "pink", "teal"];
  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash << 5) - hash + trimmed.charCodeAt(i);
    hash |= 0;
  }
  return CATEGORY_HEX[keys[Math.abs(hash) % keys.length]] ?? CATEGORY_HEX.slate;
}
