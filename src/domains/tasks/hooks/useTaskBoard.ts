import { useMemo, useState } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { seedTasks } from "../data/tasks.mock";
import {
  columnTasks,
  createTask,
  deleteTask,
  moveTask,
  subtasksOf,
  toggleDone,
  updateTask,
} from "../state/task-store";
import { TASK_STATUSES, type Task, type TaskDraft, type TaskPatch, type TaskStatus } from "../types/task.types";

export interface TaskBoard {
  /** Tasks visible in this scope (all projects when `projectId` is omitted). */
  tasks: Task[];
  columns: { status: TaskStatus; tasks: Task[] }[];
  subtasksOf: (id: string) => Task[];
  create: (draft: TaskDraft) => void;
  update: (id: string, patch: TaskPatch) => void;
  remove: (id: string) => void;
  /** `index` is the position within the target status column. */
  move: (id: string, status: TaskStatus, index: number) => void;
  toggleDone: (id: string) => void;
  draggingId: string | null;
  setDraggingId: (id: string | null) => void;
}

export function useTaskBoard(projectId?: string): TaskBoard {
  const [tasks, setTasks] = usePersistedState<Task[]>(storageKeys.tasks.board, seedTasks);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const scoped = useMemo(
    () => (projectId ? tasks.filter((t) => t.projectId === projectId) : tasks),
    [tasks, projectId],
  );

  const columns = useMemo(
    () => TASK_STATUSES.map((status) => ({ status, tasks: columnTasks(scoped, status) })),
    [scoped],
  );

  return useMemo(() => ({
    tasks: scoped,
    columns,
    subtasksOf: (id: string) => subtasksOf(scoped, id),
    create: (draft: TaskDraft) => setTasks((prev) => createTask(prev, draft)),
    update: (id: string, patch: TaskPatch) => setTasks((prev) => updateTask(prev, id, patch)),
    remove: (id: string) => setTasks((prev) => deleteTask(prev, id)),
    move: (id: string, status: TaskStatus, index: number) => setTasks((prev) => moveTask(prev, id, status, index)),
    toggleDone: (id: string) => setTasks((prev) => toggleDone(prev, id)),
    draggingId,
    setDraggingId,
  }), [scoped, columns, draggingId, setTasks]);
}
