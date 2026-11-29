import { safeFetch, SafeFetchResult } from "@/lib/api";
import type { APIKey, CreateAPIKeyResponse } from "@/types";

export const apiKeyService = {
  async getKeys(): Promise<SafeFetchResult<APIKey[]>> {
    return safeFetch<APIKey[]>("/api/api-keys");
  },

  async createKey(name: string): Promise<SafeFetchResult<CreateAPIKeyResponse>> {
    return safeFetch<CreateAPIKeyResponse>("/api/api-keys", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  async deleteKey(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/api-keys/${id}`, {
      method: "DELETE",
    });
  },
};
