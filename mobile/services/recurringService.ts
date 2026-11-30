import { safeFetch, SafeFetchResult } from "@/lib/api";
import type {
  Expense,
  Income,
  RecurringExpense,
  RecurringIncome,
  RecurringSyncResult,
  RecurringIncomeSyncResult,
} from "@/types";

export type CreateRecurringExpenseInput = Omit<RecurringExpense, "id" | "next_due_date"> & {
  next_due_date?: string | Date;
};
export type UpdateRecurringExpenseInput = Partial<Omit<RecurringExpense, "id">>;

export type CreateRecurringIncomeInput = Omit<RecurringIncome, "id" | "next_due_date"> & {
  next_due_date?: string | Date;
};
export type UpdateRecurringIncomeInput = Partial<Omit<RecurringIncome, "id">>;

export const recurringService = {
  async getRecurringExpenses(): Promise<SafeFetchResult<RecurringExpense[]>> {
    return safeFetch<RecurringExpense[]>("/api/recurring-expenses");
  },

  async createRecurringExpense(
    data: CreateRecurringExpenseInput
  ): Promise<SafeFetchResult<RecurringExpense>> {
    return safeFetch<RecurringExpense>("/api/recurring-expenses", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateRecurringExpense(
    id: string,
    data: UpdateRecurringExpenseInput
  ): Promise<SafeFetchResult<RecurringExpense>> {
    return safeFetch<RecurringExpense>(`/api/recurring-expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async executeRecurringExpenseNow(
    id: string
  ): Promise<SafeFetchResult<{ message: string; expense: Expense }>> {
    return safeFetch<{ message: string; expense: Expense }>(
      `/api/recurring-expenses/${id}/execute-now`,
      { method: "POST" }
    );
  },

  async deleteRecurringExpense(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/recurring-expenses/${id}`, {
      method: "DELETE",
    });
  },

  async syncRecurringExpenses(clientDate?: string): Promise<SafeFetchResult<RecurringSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringSyncResult>(`/api/recurring-expenses/sync${query}`, {
      method: "POST",
    });
  },

  async getRecurringIncomes(): Promise<SafeFetchResult<RecurringIncome[]>> {
    return safeFetch<RecurringIncome[]>("/api/recurring-incomes");
  },

  async createRecurringIncome(
    data: CreateRecurringIncomeInput
  ): Promise<SafeFetchResult<RecurringIncome>> {
    return safeFetch<RecurringIncome>("/api/recurring-incomes", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateRecurringIncome(
    id: string,
    data: UpdateRecurringIncomeInput
  ): Promise<SafeFetchResult<RecurringIncome>> {
    return safeFetch<RecurringIncome>(`/api/recurring-incomes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async executeRecurringIncomeNow(
    id: string
  ): Promise<SafeFetchResult<{ message: string; income: Income }>> {
    return safeFetch<{ message: string; income: Income }>(
      `/api/recurring-incomes/${id}/execute-now`,
      { method: "POST" }
    );
  },

  async deleteRecurringIncome(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/recurring-incomes/${id}`, {
      method: "DELETE",
    });
  },

  async syncRecurringIncomes(
    clientDate?: string
  ): Promise<SafeFetchResult<RecurringIncomeSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringIncomeSyncResult>(`/api/recurring-incomes/sync${query}`, {
      method: "POST",
    });
  },
};
