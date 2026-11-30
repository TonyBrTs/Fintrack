import { safeFetch, SafeFetchResult } from "@/lib/api";
import type { Expense, RecurringSyncResult } from "@/types";

export type CreateExpenseInput = Omit<Expense, "id">;
export type UpdateExpenseInput = Partial<Omit<Expense, "id">>;

export const expenseService = {
  async getExpenses(): Promise<SafeFetchResult<Expense[]>> {
    return safeFetch<Expense[]>("/api/expenses");
  },

  async createExpense(data: CreateExpenseInput): Promise<SafeFetchResult<Expense>> {
    return safeFetch<Expense>("/api/expenses", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateExpense(id: string, data: UpdateExpenseInput): Promise<SafeFetchResult<Expense>> {
    return safeFetch<Expense>(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteExpense(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/expenses/${id}`, {
      method: "DELETE",
    });
  },

  async syncRecurringExpenses(clientDate?: string): Promise<SafeFetchResult<RecurringSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringSyncResult>(`/api/recurring-expenses/sync${query}`, {
      method: "POST",
    });
  },
};
