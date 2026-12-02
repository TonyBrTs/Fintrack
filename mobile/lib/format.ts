export type TimeFilterPreset = "this_month" | "last_7_days" | "last_month" | "this_year" | "all";

export interface DateRange {
  from?: Date;
  to?: Date;
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  CRC: "₡",
  USD: "$",
  EUR: "€",
  MXN: "$",
  COP: "$",
  GBP: "£",
  ARS: "$",
  CLP: "$",
  PEN: "S/",
  BRL: "R$",
  GTQ: "Q",
  HNL: "L",
  NIO: "C$",
  DOP: "RD$",
  PAB: "B/.",
  UYU: "$U",
  PYG: "₲",
  BOB: "Bs",
  CAD: "CA$",
  CHF: "CHF ",
  JPY: "¥",
  CNY: "¥",
  AUD: "A$",
};

export interface CurrencyOption {
  value: string;
  label: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { value: "CRC", label: "Costa Rica · Colón costarricense (CRC)" },
  { value: "USD", label: "Estados Unidos · Dólar estadounidense (USD)" },
  { value: "EUR", label: "Unión Europea · Euro (EUR)" },
  { value: "MXN", label: "México · Peso mexicano (MXN)" },
  { value: "COP", label: "Colombia · Peso colombiano (COP)" },
  { value: "ARS", label: "Argentina · Peso argentino (ARS)" },
  { value: "CLP", label: "Chile · Peso chileno (CLP)" },
  { value: "PEN", label: "Perú · Sol peruano (PEN)" },
  { value: "BRL", label: "Brasil · Real brasileño (BRL)" },
  { value: "GTQ", label: "Guatemala · Quetzal (GTQ)" },
  { value: "HNL", label: "Honduras · Lempira (HNL)" },
  { value: "NIO", label: "Nicaragua · Córdoba (NIO)" },
  { value: "PAB", label: "Panamá · Balboa (PAB)" },
  { value: "DOP", label: "República Dominicana · Peso dominicano (DOP)" },
  { value: "UYU", label: "Uruguay · Peso uruguayo (UYU)" },
  { value: "PYG", label: "Paraguay · Guaraní (PYG)" },
  { value: "BOB", label: "Bolivia · Boliviano (BOB)" },
  { value: "CAD", label: "Canadá · Dólar canadiense (CAD)" },
  { value: "GBP", label: "Reino Unido · Libra esterlina (GBP)" },
  { value: "CHF", label: "Suiza · Franco suizo (CHF)" },
  { value: "JPY", label: "Japón · Yen japonés (JPY)" },
  { value: "CNY", label: "China · Yuan chino (CNY)" },
  { value: "AUD", label: "Australia · Dólar australiano (AUD)" },
];

export function getCurrencySymbol(currency: string = "CRC"): string {
  return CURRENCY_SYMBOLS[currency.toUpperCase()] ?? `${currency} `;
}

export function formatCurrency(amount: number, currency: string = "CRC"): string {
  const symbol = getCurrencySymbol(currency);
  const safe = Number.isFinite(amount) ? amount : 0;
  const fixed = Math.abs(safe).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const prefix = safe < 0 ? "-" : "";
  return `${prefix}${symbol}${withCommas}.${decPart}`;
}

export function formatLiveNumber(val: string): string {
  if (!val) return "";
  const cleaned = val.replace(/,/g, "");
  const parts = cleaned.split(".");
  let integerPart = parts[0].replace(/\D/g, "");
  const decimalPart =
    parts.length > 1 ? parts.slice(1).join("").replace(/\D/g, "").slice(0, 2) : null;

  if (integerPart) {
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  } else if (cleaned.startsWith(".")) {
    integerPart = "0";
  }

  if (decimalPart !== null) return `${integerPart}.${decimalPart}`;
  if (cleaned.includes(".")) return `${integerPart}.`;
  return integerPart;
}

export function parseLiveNumber(val: string): number {
  if (!val) return NaN;
  return parseFloat(val.replace(/,/g, ""));
}

export function getTodayLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseCalendarDate(dateInput: string | Date | null | undefined): Date {
  if (!dateInput) return new Date();
  if (typeof dateInput === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      const [y, m, d] = dateInput.split("-").map(Number);
      return new Date(y, m - 1, d, 12, 0, 0);
    }
    if (/^\d{4}-\d{2}-\d{2}T00:00:00(\.000)?Z?$/i.test(dateInput)) {
      const [y, m, d] = dateInput.split("T")[0].split("-").map(Number);
      return new Date(y, m - 1, d, 12, 0, 0);
    }
    const parsed = new Date(dateInput);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return new Date(dateInput);
}

export function formatDateDDMMYYYY(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "";
  const d = parseCalendarDate(dateInput);
  if (isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

export function formatDateGroupHeader(dateInput: string | Date): string {
  const d = parseCalendarDate(dateInput);
  if (isNaN(d.getTime())) return "";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";

  return target.toLocaleDateString("es-CR", {
    day: "numeric",
    month: "short",
    year: target.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

export function getDateRangeForPreset(preset: TimeFilterPreset): DateRange | undefined {
  const now = new Date();
  switch (preset) {
    case "this_month":
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
        to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
      };
    case "last_7_days": {
      const from = new Date(now);
      from.setDate(now.getDate() - 6);
      from.setHours(0, 0, 0, 0);
      const to = new Date(now);
      to.setHours(23, 59, 59, 999);
      return { from, to };
    }
    case "last_month":
      return {
        from: new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0),
        to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
      };
    case "this_year":
      return {
        from: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0),
        to: new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999),
      };
    case "all":
    default:
      return undefined;
  }
}

export function getCustomDateRange(fromIso: string, toIso: string): DateRange {
  const a = parseCalendarDate(fromIso);
  const b = parseCalendarDate(toIso || fromIso);
  const start = a <= b ? new Date(a) : new Date(b);
  const end = a <= b ? new Date(b) : new Date(a);
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return { from: start, to: end };
}

export function isWithinDateRange(dateInput: string | Date, range?: DateRange): boolean {
  if (!range || (!range.from && !range.to)) return true;
  const itemDate = parseCalendarDate(dateInput);
  if (isNaN(itemDate.getTime())) return false;
  if (range.from) {
    const start = new Date(range.from);
    start.setHours(0, 0, 0, 0);
    const end = new Date(range.to ?? range.from);
    end.setHours(23, 59, 59, 999);
    return itemDate >= start && itemDate <= end;
  }
  return true;
}

export function formatDueDateLabel(
  dueDateStr: string | Date,
  language: "es" | "en" = "es"
): { label: string; urgent: boolean } {
  const isEn = language === "en";
  const target = parseCalendarDate(dueDateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 3600 * 24));

  if (diffDays === 0) return { label: isEn ? "Today" : "Hoy", urgent: true };
  if (diffDays === 1) return { label: isEn ? "Tomorrow" : "Mañana", urgent: true };
  if (diffDays < 0) {
    return {
      label: isEn ? `Overdue ${Math.abs(diffDays)}d` : `Venció hace ${Math.abs(diffDays)}d`,
      urgent: true,
    };
  }
  if (diffDays <= 31) {
    return {
      label: isEn ? `In ${diffDays} days` : `En ${diffDays} días`,
      urgent: false,
    };
  }
  const months = Math.round(diffDays / 30);
  return {
    label: isEn
      ? `In ${months} ${months === 1 ? "month" : "months"}`
      : `En ${months} ${months === 1 ? "mes" : "meses"}`,
    urgent: false,
  };
}

export function formatFrequencyLabel(
  frequency: string,
  biweeklyType?: string,
  billingDay?: number,
  language: "es" | "en" = "es"
): string {
  const isEn = language === "en";
  switch (frequency) {
    case "biweekly":
      return biweeklyType === "every_15_days"
        ? isEn
          ? "Biweekly (every 15 days)"
          : "Quincenal (c/ 15 días)"
        : isEn
          ? "Biweekly (15th & month-end)"
          : "Quincenal (15 y fin de mes)";
    case "monthly":
      return isEn ? `Monthly (Day ${billingDay || 15})` : `Mensual (Día ${billingDay || 15})`;
    case "weekly":
      return isEn ? "Weekly" : "Semanal";
    case "yearly":
      return isEn ? "Yearly" : "Anual";
    default:
      return frequency;
  }
}
