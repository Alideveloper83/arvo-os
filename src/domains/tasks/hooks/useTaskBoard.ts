import { useMemo, useState } from "react";
import { useTasksCollection } from "@/domains/projects";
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
  create: (draft: TaskDraft) => Promise<boolean>;
  update: (id: string, patch: TaskPatch) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  /** `index` is the position within the target status column. */
  move: (id: string, status: TaskStatus, index: number) => Promise<boolean>;
  toggleDone: (id: string) => Promise<boolean>;
  draggingId: string | null;
  setDraggingId: (id: string | null) => void;
}

export function useTaskBoard(projectId?: string): TaskBoard {
  const [tasks, setTasks] = useTasksCollection();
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
