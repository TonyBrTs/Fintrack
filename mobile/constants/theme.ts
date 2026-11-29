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

export const darkPalette: FinTrackPalette = {
  background: "#0A0F1C",
  backgroundGradient: ["#111C35", "#0B1121", "#080B13"],
  card: "#12192B",
  cardElevated: "#182238",
  border: "#222E47",
  hairline: "#1B253B",
  text: "#F5F7FA",
  textMuted: "#93A0B8",
  primary: "#F5F7FA",
  primaryText: "#0A0F1C",
  primarySoft: "rgba(245, 247, 250, 0.10)",
  accentBar: "#93C5FD",
  accentTrack: "#1C263D",
  income: "#34D399",
  incomeSoft: "rgba(52, 211, 153, 0.14)",
  expense: "#FB7185",
  expenseSoft: "rgba(251, 113, 133, 0.13)",
  warning: "#FBBF24",
  warningSoft: "rgba(251, 191, 36, 0.14)",
  tabBar: "#0B101E",
  tabActive: "#F5F7FA",
  tabInactive: "#6A768F",
  inputBg: "#151E33",
  overlay: "rgba(4, 7, 15, 0.78)",
};

export const lightPalette: FinTrackPalette = {
  background: "#F4F6FA",
  backgroundGradient: ["#EAF0FB", "#F4F6FA", "#F7F8FC"],
  card: "#FFFFFF",
  cardElevated: "#EEF2F8",
  border: "#E2E7F0",
  hairline: "#EAEEF5",
  text: "#0F172A",
  textMuted: "#5E6A7D",
  primary: "#0F172A",
  primaryText: "#FFFFFF",
  primarySoft: "rgba(15, 23, 42, 0.08)",
  accentBar: "#2563EB",
  accentTrack: "#E5EAF3",
  income: "#0F766E",
  incomeSoft: "rgba(15, 118, 110, 0.11)",
  expense: "#BE123C",
  expenseSoft: "rgba(190, 18, 60, 0.10)",
  warning: "#B45309",
  warningSoft: "rgba(180, 83, 9, 0.12)",
  tabBar: "#FFFFFF",
  tabActive: "#0F172A",
  tabInactive: "#8A94A6",
  inputBg: "#EFF3F9",
  overlay: "rgba(15, 23, 42, 0.55)",
};

// Use proportional sans-serif with tabular-nums so currency digits stay tight and crisp on Android
export const monoFontFamily: string | undefined = undefined;

export const CATEGORY_HEX: Record<string, string> = {
  emerald: "#34D399",
  blue: "#60A5FA",
  purple: "#A78BFA",
  amber: "#FBBF24",
  rose: "#FB7185",
  cyan: "#22D3EE",
  indigo: "#818CF8",
  pink: "#F472B6",
  orange: "#FB923C",
  teal: "#2DD4BF",
  slate: "#94A3B8",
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
