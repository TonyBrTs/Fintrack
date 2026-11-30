import { safeFetch, SafeFetchResult } from "@/lib/api";
import type { Income, RecurringIncomeSyncResult } from "@/types";

export type CreateIncomeInput = Omit<Income, "id">;
export type UpdateIncomeInput = Partial<Omit<Income, "id">>;

export const incomeService = {
  async getIncomes(): Promise<SafeFetchResult<Income[]>> {
    return safeFetch<Income[]>("/api/incomes");
  },

  async createIncome(data: CreateIncomeInput): Promise<SafeFetchResult<Income>> {
    return safeFetch<Income>("/api/incomes", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateIncome(id: string, data: UpdateIncomeInput): Promise<SafeFetchResult<Income>> {
    return safeFetch<Income>(`/api/incomes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteIncome(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/incomes/${id}`, {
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
