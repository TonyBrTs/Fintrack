import { safeFetch, SafeFetchResult } from "@/lib/api";
import {
  enqueueOperation,
  isLocalTempId,
  makeLocalTempId,
  mergePendingIntoList,
  readResourceCache,
  setOfflineFlag,
  writeResourceCache,
} from "@/lib/offlineStore";
import type { Category } from "@/types";

export interface CreateCategoryInput {
  name: string;
  type: "expense" | "income";
  color?: string;
  icon?: string;
}

export const categoryService = {
  async getCategories(filterType?: "expense" | "income"): Promise<SafeFetchResult<Category[]>> {
    const query = filterType ? `?type=${filterType}` : "";
    const res = await safeFetch<Category[]>(`/api/categories${query}`);
    if (res.ok && Array.isArray(res.data)) {
      setOfflineFlag(false);
      if (!filterType) {
        const merged = await mergePendingIntoList("categories", res.data);
        await writeResourceCache("categories", merged);
        return { ...res, data: merged };
      }
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const cached = await readResourceCache<Category>("categories");
      if (cached) {
        const filtered = filterType ? cached.filter((c) => c.type === filterType) : cached;
        return { ok: true, status: 200, data: filtered };
      }
    }
    return res;
  },

  async createCategory(data: CreateCategoryInput): Promise<SafeFetchResult<Category>> {
    const res = await safeFetch<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (res.ok && res.data) {
      setOfflineFlag(false);
      const cached = (await readResourceCache<Category>("categories")) ?? [];
      await writeResourceCache("categories", [res.data, ...cached.filter((c) => c.id !== res.data!.id)]);
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      const tempId = makeLocalTempId("cat");
      const optimistic: Category = {
        id: tempId,
        name: data.name,
        type: data.type,
        color: data.color || "blue",
        icon: data.icon,
        is_default: false,
      };
      const cached = (await readResourceCache<Category>("categories")) ?? [];
      await writeResourceCache("categories", [optimistic, ...cached]);
      await enqueueOperation({
        resource: "categories",
        method: "POST",
        endpoint: "/api/categories",
        targetId: tempId,
        payload: data as unknown as Record<string, unknown>,
      });
      return { ok: true, status: 200, data: optimistic };
    }
    return res;
  },

  async deleteCategory(id: string, reassignTo?: string): Promise<SafeFetchResult<unknown>> {
    const query = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : "";
    const endpoint = `/api/categories/${id}${query}`;

    const removeLocal = async () => {
      const cached = (await readResourceCache<Category>("categories")) ?? [];
      await writeResourceCache("categories", cached.filter((c) => c.id !== id));
    };

    if (isLocalTempId(id)) {
      await removeLocal();
      await enqueueOperation({
        resource: "categories",
        method: "DELETE",
        endpoint,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminada localmente" } };
    }

    const res = await safeFetch<unknown>(endpoint, { method: "DELETE" });
    if (res.ok) {
      setOfflineFlag(false);
      await removeLocal();
      return res;
    }
    if (res.status === 0) {
      setOfflineFlag(true);
      await removeLocal();
      await enqueueOperation({
        resource: "categories",
        method: "DELETE",
        endpoint,
        targetId: id,
      });
      return { ok: true, status: 200, data: { message: "Eliminada localmente" } };
    }
    return res;
  },
};
