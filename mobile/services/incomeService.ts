import { safeFetch, SafeFetchResult } from "@/lib/api";
import { createOfflineCrud } from "@/lib/offlineStore";
import type { Income, RecurringIncomeSyncResult } from "@/types";

export type CreateIncomeInput = Omit<Income, "id">;
export type UpdateIncomeInput = Partial<Omit<Income, "id">>;

const crud = createOfflineCrud<Income, CreateIncomeInput, UpdateIncomeInput>({
  resource: "incomes",
  endpoint: "/api/incomes",
  tempIdPrefix: "inc",
});

export const incomeService = {
  getIncomes: () => crud.list(),
  createIncome: (data: CreateIncomeInput) => crud.create(data),
  updateIncome: (id: string, data: UpdateIncomeInput) => crud.update(id, data),
  deleteIncome: (id: string) => crud.remove(id),

  async syncRecurringIncomes(
    clientDate?: string
  ): Promise<SafeFetchResult<RecurringIncomeSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringIncomeSyncResult>(`/api/recurring-incomes/sync${query}`, {
      method: "POST",
    });
  },
};
