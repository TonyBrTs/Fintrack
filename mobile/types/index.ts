export type ExpenseCategory =
  | "Alimentación"
  | "Transporte"
  | "Servicios"
  | "Entretenimiento"
  | "Salud"
  | "Metas"
  | "Otros"
  | (string & {});

export interface Expense {
  id: string;
  amount: number;
  currency: string;
  description: string;
  category: ExpenseCategory;
  date: Date | string;
  payment_method: string;
}

export type IncomeSource =
  | "Salario"
  | "Freelance"
  | "Inversiones"
  | "Regalo"
  | "Otros"
  | (string & {});

export interface Income {
  id: string;
  amount: number;
  currency: string;
  description: string;
  source: IncomeSource;
  date: Date | string;
  payment_method: string;
}

export interface Goal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: Date | string;
  category: string;
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  type: "expense" | "income";
  color?: string;
  icon?: string;
  is_default: boolean;
  created_at?: string;
}

export type RecurringFrequency = "biweekly" | "monthly" | "weekly" | "yearly";
export type BiweeklyType = "15_and_last_day" | "every_15_days";

export interface RecurringExpense {
  id: string;
  user_id?: string;
  description: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  payment_method: string;
  frequency: RecurringFrequency;
  biweekly_type?: BiweeklyType;
  billing_day?: number;
  start_date: string | Date;
  end_date?: string | Date | null;
  next_due_date: string | Date;
  last_executed_at?: string | Date | null;
  is_active: boolean;
  auto_register: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RecurringSyncResult {
  processed_count: number;
  expenses: Expense[];
}

export interface RecurringIncome {
  id: string;
  user_id?: string;
  description: string;
  amount: number;
  currency: string;
  source: IncomeSource;
  payment_method: string;
  frequency: RecurringFrequency;
  biweekly_type?: BiweeklyType;
  billing_day?: number;
  start_date: string | Date;
  end_date?: string | Date | null;
  next_due_date: string | Date;
  last_executed_at?: string | Date | null;
  is_active: boolean;
  auto_register: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RecurringIncomeSyncResult {
  processed_count: number;
  incomes: Income[];
}

export type PaymentMethodType = "credit" | "debit" | "cash" | "transfer" | "wallet" | "other";

export interface PaymentMethodRecord {
  id: string;
  user_id?: string;
  name: string;
  type: PaymentMethodType;
  last4?: string | null;
  color?: string;
  created_at?: string;
}

export function formatPaymentMethodLabel(name: string, last4?: string | null): string {
  const cleanName = name.trim();
  const cleanLast4 = (last4 || "").replace(/\D/g, "").slice(0, 4);
  return cleanLast4.length === 4 ? `${cleanName} (*${cleanLast4})` : cleanName;
}

export const PAYMENT_METHODS = [
  "Tarjeta de Crédito",
  "Tarjeta de Débito",
  "Efectivo",
  "Transferencia",
  "Billetera Digital",
  "Otro",
] as const;

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Alimentación",
  "Transporte",
  "Servicios",
  "Entretenimiento",
  "Salud",
  "Metas",
  "Otros",
] as const;

export const DEFAULT_INCOME_SOURCES = [
  "Salario",
  "Freelance",
  "Inversiones",
  "Regalo",
  "Otros",
] as const;

export type BankId =
  | "bac"
  | "bncr"
  | "bcr"
  | "popular"
  | "scotiabank"
  | "davivienda"
  | "promerica"
  | "lafise"
  | "coopealianza"
  | "coopenae"
  | "wink"
  | "multimoney"
  | "other";

export type CardType = "credit" | "debit" | "account";
export type CardNetwork = "visa" | "mastercard" | "amex" | "carnet" | "other";

export interface VaultCard {
  id: string;
  user_id?: string;
  bank: BankId;
  bank_name: string;
  card_type: CardType;
  card_network: CardNetwork;
  alias: string;
  cardholder_name: string;
  card_number: string;
  last4: string;
  iban?: string;
  sinpe_movil?: string;
  clabe?: string;
  account_number?: string;
  expiration_date?: string;
  cvv?: string;
  cut_off_day?: number | null;
  payment_due_day?: number | null;
  credit_limit?: number | null;
  currency: string;
  color_scheme?: string;
  bank_phone?: string;
  notes?: string;
  is_favorite?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface APIKey {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  key_last4: string;
  created_at: string;
  last_used_at?: string | null;
  expires_at?: string | null;
  is_active: boolean;
}

export interface CreateAPIKeyResponse {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  key_last4: string;
  created_at: string;
  plain_key: string;
  is_active: boolean;
}
