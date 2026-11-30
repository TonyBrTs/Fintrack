import { safeFetch, SafeFetchResult } from "@/lib/api";
import { createOfflineCrud } from "@/lib/offlineStore";
import type { Expense, RecurringSyncResult } from "@/types";

export type CreateExpenseInput = Omit<Expense, "id">;
export type UpdateExpenseInput = Partial<Omit<Expense, "id">>;

const crud = createOfflineCrud<Expense, CreateExpenseInput, UpdateExpenseInput>({
  resource: "expenses",
  endpoint: "/api/expenses",
  tempIdPrefix: "exp",
});

export const expenseService = {
  getExpenses: () => crud.list(),
  createExpense: (data: CreateExpenseInput) => crud.create(data),
  updateExpense: (id: string, data: UpdateExpenseInput) => crud.update(id, data),
  deleteExpense: (id: string) => crud.remove(id),

  async syncRecurringExpenses(clientDate?: string): Promise<SafeFetchResult<RecurringSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringSyncResult>(`/api/recurring-expenses/sync${query}`, {
      method: "POST",
    });
  },
};
