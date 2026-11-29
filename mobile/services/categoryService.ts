import { safeFetch, SafeFetchResult } from "@/lib/api";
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
    return safeFetch<Category[]>(`/api/categories${query}`);
  },

  async createCategory(data: CreateCategoryInput): Promise<SafeFetchResult<Category>> {
    return safeFetch<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async deleteCategory(id: string, reassignTo?: string): Promise<SafeFetchResult<unknown>> {
    const query = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : "";
    return safeFetch<unknown>(`/api/categories/${id}${query}`, {
      method: "DELETE",
    });
  },
};
