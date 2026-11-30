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
import type { Income, RecurringIncomeSyncResult } from "@/types";

export type CreateIncomeInput = Omit<Income, "id">;
export type UpdateIncomeInput = Partial<Omit<Income, "id">>;

export const incomeService = {
  async getIncomes(): Promise<SafeFetchResult<Income[]>> {
    const res = await safeFetch<Income[]>("/api/incomes");
    if (res.ok && Array.isArray(res.data)) {
      setOfflineFlag(false);
      const merged = await mergePendingIntoList("incomes", res.data);
      await writeResourceCache("incomes", merged);
      return { ...res, data: merged };
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const cached = await readResourceCache<Income>("incomes");
      if (cached) {
        return { ok: true, status: 200, data: cached };
      }
    }
    return res;
  },

  async createIncome(data: CreateIncomeInput): Promise<SafeFetchResult<Income>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as CreateIncomeInput;
    const res = await safeFetch<Income>("/api/incomes", {
      method: "POST",
      body: JSON.stringify(normalized),
    });
    if (res.ok && res.data) {
      setOfflineFlag(false);
      const cached = (await readResourceCache<Income>("incomes")) ?? [];
      await writeResourceCache("incomes", [res.data, ...cached.filter((i) => i.id !== res.data!.id)]);
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const tempId = makeLocalTempId("inc");
      const optimistic: Income = { id: tempId, ...normalized };
      const cached = (await readResourceCache<Income>("incomes")) ?? [];
      await writeResourceCache("incomes", [optimistic, ...cached]);
      await enqueueOperation({
        resource: "incomes",
        method: "POST",
        endpoint: "/api/incomes",
        targetId: tempId,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: optimistic };
    }
    return res;
  },

  async updateIncome(id: string, data: UpdateIncomeInput): Promise<SafeFetchResult<Income>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as UpdateIncomeInput;
    const applyLocalUpdate = async (): Promise<Income> => {
      const cached = (await readResourceCache<Income>("incomes")) ?? [];
      let updatedItem: Income = { ...(normalized as Income), id };
      const next = cached.map((i) => {
        if (i.id !== id) return i;
        updatedItem = { ...i, ...normalized };
        return updatedItem;
      });
      await writeResourceCache("incomes", next);
      return updatedItem;
    };

    if (isLocalTempId(id)) {
      const updated = await applyLocalUpdate();
      await enqueueOperation({
        resource: "incomes",
        method: "PUT",
        endpoint: `/api/incomes/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }

    const res = await safeFetch<Income>(`/api/incomes/${id}`, {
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
        resource: "incomes",
        method: "PUT",
        endpoint: `/api/incomes/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }
    return res;
  },

  async deleteIncome(id: string): Promise<SafeFetchResult<{ message: string }>> {
    const removeLocal = async () => {
      const cached = (await readResourceCache<Income>("incomes")) ?? [];
      await writeResourceCache("incomes", cached.filter((i) => i.id !== id));
    };

    if (isLocalTempId(id)) {
      await removeLocal();
      await enqueueOperation({
        resource: "incomes",
        method: "DELETE",
        endpoint: `/api/incomes/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }

    const res = await safeFetch<{ message: string }>(`/api/incomes/${id}`, {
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
        resource: "incomes",
        method: "DELETE",
        endpoint: `/api/incomes/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }
    return res;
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
