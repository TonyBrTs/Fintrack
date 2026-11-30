import { safeFetch, SafeFetchResult } from "@/lib/api";
import { createRestCrud } from "@/lib/crudFactory";
import type { Expense, RecurringSyncResult } from "@/types";

export type CreateExpenseInput = Omit<Expense, "id">;
export type UpdateExpenseInput = Partial<Omit<Expense, "id">>;

const crud = createRestCrud<Expense, CreateExpenseInput, UpdateExpenseInput>("/api/expenses");

export const expenseService = {
  getExpenses: () => crud.list(),
  createExpense: (data: CreateExpenseInput) => crud.create(data),
  updateExpense: (id: string, data: UpdateExpenseInput) => crud.update(id, data),
  deleteExpense: (id: string) => crud.remove(id),

  async syncRecurringExpenses(clientDate?: string): Promise<SafeFetchResult<RecurringSyncResult>> {
    const dateQuery = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringSyncResult>(`/api/recurring-expenses/sync${dateQuery}`, {
      method: "POST",
    });
  },
};
