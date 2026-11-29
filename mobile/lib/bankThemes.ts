import type { BankId, CardNetwork } from "@/types";

export interface MobileBankTheme {
  id: BankId;
  name: string;
  shortName: string;
  gradient: [string, string, string];
  accent: string;
  defaultNetwork: CardNetwork;
  bankPhone?: string;
}

export const BANK_THEMES: Record<BankId, MobileBankTheme> = {
  bac: {
    id: "bac",
    name: "BAC Credomatic",
    shortName: "BAC",
    gradient: ["#C80815", "#8F040C", "#420206"],
    accent: "#FFFFFF",
    defaultNetwork: "visa",
    bankPhone: "2295-9898",
  },
  bncr: {
    id: "bncr",
    name: "Banco Nacional (BNCR)",
    shortName: "BN",
    gradient: ["#00357A", "#00204C", "#001028"],
    accent: "#F2A900",
    defaultNetwork: "visa",
    bankPhone: "2212-2000",
  },
  bcr: {
    id: "bcr",
    name: "Banco de Costa Rica (BCR)",
    shortName: "BCR",
    gradient: ["#0036A8", "#002068", "#4A0F24"],
    accent: "#FB7185",
    defaultNetwork: "mastercard",
    bankPhone: "2211-1111",
  },
  popular: {
    id: "popular",
    name: "Banco Popular",
    shortName: "POPULAR",
    gradient: ["#007A3D", "#004F27", "#002914"],
    accent: "#F9A01B",
    defaultNetwork: "visa",
    bankPhone: "2202-2020",
  },
  scotiabank: {
    id: "scotiabank",
    name: "Scotiabank",
    shortName: "Scotiabank",
    gradient: ["#D9121B", "#8F050B", "#3B0204"],
    accent: "#FFFFFF",
    defaultNetwork: "mastercard",
    bankPhone: "8001-726842",
  },
  davivienda: {
    id: "davivienda",
    name: "Davivienda",
    shortName: "DAVIVIENDA",
    gradient: ["#DC1E26", "#990D13", "#3D0407"],
    accent: "#FFCC00",
    defaultNetwork: "mastercard",
    bankPhone: "2287-1111",
  },
  promerica: {
    id: "promerica",
    name: "Banco Promerica",
    shortName: "PROMERICA",
    gradient: ["#008542", "#005A2C", "#002B15"],
    accent: "#86EFAC",
    defaultNetwork: "visa",
    bankPhone: "2519-8090",
  },
  lafise: {
    id: "lafise",
    name: "Banco LAFISE",
    shortName: "LAFISE",
    gradient: ["#006837", "#004524", "#001F10"],
    accent: "#D4AF37",
    defaultNetwork: "visa",
    bankPhone: "2246-0800",
  },
  coopealianza: {
    id: "coopealianza",
    name: "Coopealianza",
    shortName: "COOPEALIANZA",
    gradient: ["#0E7490", "#155E75", "#083344"],
    accent: "#67E8F9",
    defaultNetwork: "visa",
  },
  coopenae: {
    id: "coopenae",
    name: "Coopenae",
    shortName: "COOPENAE",
    gradient: ["#1D4ED8", "#1E3A8A", "#172554"],
    accent: "#93C5FD",
    defaultNetwork: "visa",
  },
  wink: {
    id: "wink",
    name: "Wink",
    shortName: "WINK",
    gradient: ["#7C3AED", "#5B21B6", "#2E1065"],
    accent: "#C4B5FD",
    defaultNetwork: "mastercard",
  },
  multimoney: {
    id: "multimoney",
    name: "MultiMoney",
    shortName: "MULTIMONEY",
    gradient: ["#1E293B", "#0F172A", "#020617"],
    accent: "#38BDF8",
    defaultNetwork: "visa",
  },
  other: {
    id: "other",
    name: "Otro Banco",
    shortName: "FINTRACK",
    gradient: ["#1E293B", "#111827", "#090B10"],
    accent: "#CBD5E1",
    defaultNetwork: "other",
  },
};

export const BANK_LIST: MobileBankTheme[] = Object.values(BANK_THEMES);

export function getBankTheme(bankId?: string | null): MobileBankTheme {
  if (!bankId) return BANK_THEMES.other;
  return BANK_THEMES[bankId as BankId] ?? BANK_THEMES.other;
}
