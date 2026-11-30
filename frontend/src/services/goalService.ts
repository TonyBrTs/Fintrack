import { createRestCrud } from "@/lib/crudFactory";
import type { Goal } from "@/types";

export type CreateGoalInput = Omit<Goal, "id">;
export type UpdateGoalInput = Partial<Goal>;

const crud = createRestCrud<Goal, CreateGoalInput, UpdateGoalInput>("/api/goals");

export const goalService = {
  getGoals: () => crud.list(),
  createGoal: (data: CreateGoalInput) => crud.create(data),
  updateGoal: (id: string, data: UpdateGoalInput) => crud.update(id, data),
  deleteGoal: (id: string) => crud.remove(id),
};
