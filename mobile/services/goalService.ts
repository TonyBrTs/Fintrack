import { safeFetch, SafeFetchResult } from "@/lib/api";
import type { Goal } from "@/types";

export type CreateGoalInput = Omit<Goal, "id">;
export type UpdateGoalInput = Partial<Goal>;

export const goalService = {
  async getGoals(): Promise<SafeFetchResult<Goal[]>> {
    return safeFetch<Goal[]>("/api/goals");
  },

  async createGoal(data: CreateGoalInput): Promise<SafeFetchResult<Goal>> {
    return safeFetch<Goal>("/api/goals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateGoal(id: string, data: UpdateGoalInput): Promise<SafeFetchResult<Goal>> {
    return safeFetch<Goal>(`/api/goals/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteGoal(id: string): Promise<SafeFetchResult<{ message: string }>> {
    return safeFetch<{ message: string }>(`/api/goals/${id}`, {
      method: "DELETE",
    });
  },
};
