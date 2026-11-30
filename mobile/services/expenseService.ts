import { safeFetch, SafeFetchResult } from "@/lib/api";
import {
  enqueueOperation,
  isLocalTempId,
  makeLocalTempId,
  mergePendingIntoList,
  normalizePayloadDates,
  readResourceCache,
  setOfflineFlag,
  writeResourceCache,
} from "@/lib/offlineStore";
import type { Expense, RecurringSyncResult } from "@/types";

export type CreateExpenseInput = Omit<Expense, "id">;
export type UpdateExpenseInput = Partial<Omit<Expense, "id">>;

export const expenseService = {
  async getExpenses(): Promise<SafeFetchResult<Expense[]>> {
    const res = await safeFetch<Expense[]>("/api/expenses");
    if (res.ok && Array.isArray(res.data)) {
      setOfflineFlag(false);
      const merged = await mergePendingIntoList("expenses", res.data);
      await writeResourceCache("expenses", merged);
      return { ...res, data: merged };
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const cached = await readResourceCache<Expense>("expenses");
      if (cached) {
        return { ok: true, status: 200, data: cached };
      }
    }
    return res;
  },

  async createExpense(data: CreateExpenseInput): Promise<SafeFetchResult<Expense>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as CreateExpenseInput;
    const res = await safeFetch<Expense>("/api/expenses", {
      method: "POST",
      body: JSON.stringify(normalized),
    });
    if (res.ok && res.data) {
      setOfflineFlag(false);
      const cached = (await readResourceCache<Expense>("expenses")) ?? [];
      await writeResourceCache("expenses", [res.data, ...cached.filter((e) => e.id !== res.data!.id)]);
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const tempId = makeLocalTempId("exp");
      const optimistic: Expense = { id: tempId, ...normalized };
      const cached = (await readResourceCache<Expense>("expenses")) ?? [];
      await writeResourceCache("expenses", [optimistic, ...cached]);
      await enqueueOperation({
        resource: "expenses",
        method: "POST",
        endpoint: "/api/expenses",
        targetId: tempId,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: optimistic };
    }
    return res;
  },

  async updateExpense(id: string, data: UpdateExpenseInput): Promise<SafeFetchResult<Expense>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as UpdateExpenseInput;
    const applyLocalUpdate = async (): Promise<Expense> => {
      const cached = (await readResourceCache<Expense>("expenses")) ?? [];
      let updatedItem: Expense = { ...(normalized as Expense), id };
      const next = cached.map((e) => {
        if (e.id !== id) return e;
        updatedItem = { ...e, ...normalized };
        return updatedItem;
      });
      await writeResourceCache("expenses", next);
      return updatedItem;
    };

    if (isLocalTempId(id)) {
      const updated = await applyLocalUpdate();
      await enqueueOperation({
        resource: "expenses",
        method: "PUT",
        endpoint: `/api/expenses/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }

    const res = await safeFetch<Expense>(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(normalized),
    });
    if (res.ok) {
      setOfflineFlag(false);
      await applyLocalUpdate();
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const updated = await applyLocalUpdate();
      await enqueueOperation({
        resource: "expenses",
        method: "PUT",
        endpoint: `/api/expenses/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }
    return res;
  },

  async deleteExpense(id: string): Promise<SafeFetchResult<{ message: string }>> {
    const removeLocal = async () => {
      const cached = (await readResourceCache<Expense>("expenses")) ?? [];
      await writeResourceCache("expenses", cached.filter((e) => e.id !== id));
    };

    if (isLocalTempId(id)) {
      await removeLocal();
      await enqueueOperation({
        resource: "expenses",
        method: "DELETE",
        endpoint: `/api/expenses/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }

    const res = await safeFetch<{ message: string }>(`/api/expenses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setOfflineFlag(false);
      await removeLocal();
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      await removeLocal();
      await enqueueOperation({
        resource: "expenses",
        method: "DELETE",
        endpoint: `/api/expenses/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }
    return res;
  },

  async syncRecurringExpenses(clientDate?: string): Promise<SafeFetchResult<RecurringSyncResult>> {
    const query = clientDate ? `?client_date=${encodeURIComponent(clientDate)}` : "";
    return safeFetch<RecurringSyncResult>(`/api/recurring-expenses/sync${query}`, {
      method: "POST",
    });
  },
};
