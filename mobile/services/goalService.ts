import { createOfflineCrud } from "@/lib/offlineStore";
import type { Goal } from "@/types";

export type CreateGoalInput = Omit<Goal, "id">;
export type UpdateGoalInput = Partial<Goal>;

const crud = createOfflineCrud<Goal, CreateGoalInput, UpdateGoalInput>({
  resource: "goals",
  endpoint: "/api/goals",
  tempIdPrefix: "goal",
});

export const goalService = {
  getGoals: () => crud.list(),
  createGoal: (data: CreateGoalInput) => crud.create(data),
  updateGoal: (id: string, data: UpdateGoalInput) => crud.update(id, data),
  deleteGoal: (id: string) => crud.remove(id),
};
