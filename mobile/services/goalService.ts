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
import type { Goal } from "@/types";

export type CreateGoalInput = Omit<Goal, "id">;
export type UpdateGoalInput = Partial<Goal>;

export const goalService = {
  async getGoals(): Promise<SafeFetchResult<Goal[]>> {
    const res = await safeFetch<Goal[]>("/api/goals");
    if (res.ok && Array.isArray(res.data)) {
      setOfflineFlag(false);
      const merged = await mergePendingIntoList("goals", res.data);
      await writeResourceCache("goals", merged);
      return { ...res, data: merged };
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const cached = await readResourceCache<Goal>("goals");
      if (cached) {
        return { ok: true, status: 200, data: cached };
      }
    }
    return res;
  },

  async createGoal(data: CreateGoalInput): Promise<SafeFetchResult<Goal>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as CreateGoalInput;
    const res = await safeFetch<Goal>("/api/goals", {
      method: "POST",
      body: JSON.stringify(normalized),
    });
    if (res.ok && res.data) {
      setOfflineFlag(false);
      const cached = (await readResourceCache<Goal>("goals")) ?? [];
      await writeResourceCache("goals", [res.data, ...cached.filter((g) => g.id !== res.data!.id)]);
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const tempId = makeLocalTempId("goal");
      const optimistic: Goal = { id: tempId, ...normalized };
      const cached = (await readResourceCache<Goal>("goals")) ?? [];
      await writeResourceCache("goals", [optimistic, ...cached]);
      await enqueueOperation({
        resource: "goals",
        method: "POST",
        endpoint: "/api/goals",
        targetId: tempId,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: optimistic };
    }
    return res;
  },

  async updateGoal(id: string, data: UpdateGoalInput): Promise<SafeFetchResult<Goal>> {
    const normalized = normalizePayloadDates(data as unknown as Record<string, unknown>) as unknown as UpdateGoalInput;
    const applyLocalUpdate = async (): Promise<Goal> => {
      const cached = (await readResourceCache<Goal>("goals")) ?? [];
      let updatedItem: Goal = { ...(normalized as Goal), id };
      const next = cached.map((g) => {
        if (g.id !== id) return g;
        updatedItem = { ...g, ...normalized };
        return updatedItem;
      });
      await writeResourceCache("goals", next);
      return updatedItem;
    };

    if (isLocalTempId(id)) {
      const updated = await applyLocalUpdate();
      await enqueueOperation({
        resource: "goals",
        method: "PUT",
        endpoint: `/api/goals/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }

    const res = await safeFetch<Goal>(`/api/goals/${id}`, {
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
        resource: "goals",
        method: "PUT",
        endpoint: `/api/goals/${id}`,
        targetId: id,
        payload: normalized as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: updated };
    }
    return res;
  },

  async deleteGoal(id: string): Promise<SafeFetchResult<{ message: string }>> {
    const removeLocal = async () => {
      const cached = (await readResourceCache<Goal>("goals")) ?? [];
      await writeResourceCache("goals", cached.filter((g) => g.id !== id));
    };

    if (isLocalTempId(id)) {
      await removeLocal();
      await enqueueOperation({
        resource: "goals",
        method: "DELETE",
        endpoint: `/api/goals/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }

    const res = await safeFetch<{ message: string }>(`/api/goals/${id}`, {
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
        resource: "goals",
        method: "DELETE",
        endpoint: `/api/goals/${id}`,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminado localmente" } };
    }
    return res;
  },
};
