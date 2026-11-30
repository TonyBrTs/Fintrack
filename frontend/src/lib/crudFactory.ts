import { safeFetch, SafeFetchResult } from "@/lib/api";

export interface RestCrudClient<T, CreateInput, UpdateInput> {
  list: () => Promise<SafeFetchResult<T[]>>;
  create: (data: CreateInput) => Promise<SafeFetchResult<T>>;
  update: (id: string, data: UpdateInput) => Promise<SafeFetchResult<T>>;
  remove: (id: string) => Promise<SafeFetchResult<{ message: string }>>;
}

/**
 * Shared REST CRUD factory for frontend services backed by safeFetch.
 */
export function createRestCrud<T, CreateInput, UpdateInput>(
  endpoint: string
): RestCrudClient<T, CreateInput, UpdateInput> {
  return {
    list: () => safeFetch<T[]>(endpoint),
    create: (data) =>
      safeFetch<T>(endpoint, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id, data) =>
      safeFetch<T>(`${endpoint}/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    remove: (id) =>
      safeFetch<{ message: string }>(`${endpoint}/${id}`, {
        method: "DELETE",
      }),
  };
}
