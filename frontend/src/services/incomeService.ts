import { safeFetch, SafeFetchResult } from "@/lib/api";
import { createRestCrud } from "@/lib/crudFactory";
import type { Income, RecurringIncomeSyncResult } from "@/types";

export type CreateIncomeInput = Omit<Income, "id">;
export type UpdateIncomeInput = Partial<Omit<Income, "id">>;

const crud = createRestCrud<Income, CreateIncomeInput, UpdateIncomeInput>("/api/incomes");

export const incomeService = {
  getIncomes: () => crud.list(),
  createIncome: (data: CreateIncomeInput) => crud.create(data),
  updateIncome: (id: string, data: UpdateIncomeInput) => crud.update(id, data),
  deleteIncome: (id: string) => crud.remove(id),

  async syncRecurringIncomes(
    clientDate?: string
  ): Promise<SafeFetchResult<RecurringIncomeSyncResult>> {
    const dateQuery = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringIncomeSyncResult>(`/api/recurring-incomes/sync${dateQuery}`, {
      method: "POST",
    });
  },
};
