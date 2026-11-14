import type { Task, TaskDraft, TaskPatch, TaskStatus } from "../types/task.types";

const nowIso = () => new Date().toISOString();

export function newTaskId(): string {
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const byOrder = (a: Task, b: Task) => a.order - b.order;

/** Tasks of one column, in display order (excludes `movingId` when given). */
export function columnTasks(tasks: Task[], status: TaskStatus, excludeId?: string): Task[] {
  return tasks.filter((t) => t.status === status && t.id !== excludeId).sort(byOrder);
}

/** Rebuild the array after placing `id` into its project's `status` column at `index`. */
function placeInColumn(tasks: Task[], id: string, status: TaskStatus, index: number): Task[] {
  const moving = tasks.find((t) => t.id === id);
  if (!moving) return tasks;
  const stamp = nowIso();
  const updated: Task = {
    ...moving,
    status,
    updatedAt: stamp,
    completedAt: status === "DONE" ? (moving.completedAt ?? stamp) : null,
  };
  const others = tasks.filter((t) => t.id !== id);
  const sameStatus = others.filter((t) => t.status === status);
  const dest = sameStatus.filter((t) => t.projectId === moving.projectId).sort(byOrder);
  const clamped = Math.max(0, Math.min(index, dest.length));
  dest.splice(clamped, 0, updated);
  return [
    ...others.filter((t) => t.status !== status),
    ...sameStatus.filter((t) => t.projectId !== moving.projectId),
    ...dest.map((t, i) => (t.order === i ? t : { ...t, order: i })),
  ];
}

export function createTask(tasks: Task[], draft: TaskDraft): Task[] {
  const stamp = nowIso();
  const status = draft.status ?? "TODO";
  const task: Task = {
    id: newTaskId(),
    origin: "user",
    projectId: draft.projectId,
    title: draft.title.trim(),
    description: draft.description?.trim() ?? "",
    status,
    priority: draft.priority ?? "MEDIUM",
    assigneeId: draft.assigneeId?.trim() || undefined,
    dueDate: draft.dueDate || undefined,
    parentTaskId: draft.parentTaskId || undefined,
    createdAt: stamp,
    updatedAt: stamp,
    completedAt: status === "DONE" ? stamp : null,
    order: tasks.filter((t) => t.status === status && t.projectId === draft.projectId).length,
  };
  return [...tasks, task];
}

export function updateTask(tasks: Task[], id: string, patch: TaskPatch): Task[] {
  const target = tasks.find((t) => t.id === id);
  if (!target) return tasks;
  const { status: nextStatus, ...rest } = patch;
  const merged: Task = { ...target, ...rest, status: nextStatus ?? target.status, updatedAt: nowIso() };
  // Enforce the one-level subtask rule: parents must be top-level and not self.
  if (rest.parentTaskId !== undefined) {
    const parent = tasks.find((t) => t.id === rest.parentTaskId);
    merged.parentTaskId = parent && !parent.parentTaskId && parent.id !== id ? parent.id : undefined;
  }
  const base = tasks.map((t) => (t.id === id ? merged : t));
  if (merged.status !== target.status) {
    return placeInColumn(base, id, merged.status, columnTasks(base, merged.status, id).length);
  }
  return base.map((t) =>
    t.id === id && t.status === "DONE" && !t.completedAt ? { ...t, completedAt: nowIso() } : t,
  );
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  // One level of nesting: removing a parent removes its subtasks with it.
  return tasks.filter((t) => t.id !== id && t.parentTaskId !== id);
}

export function moveTask(tasks: Task[], id: string, status: TaskStatus, index: number): Task[] {
  return placeInColumn(tasks, id, status, index);
}

export function toggleDone(tasks: Task[], id: string): Task[] {
  const target = tasks.find((t) => t.id === id);
  if (!target) return tasks;
  if (target.status === "DONE") return moveTask(tasks, id, "TODO", 0);
  return moveTask(tasks, id, "DONE", columnTasks(tasks, "DONE", id).length);
}

/** Direct subtasks of `id`, in column order. */
export function subtasksOf(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.parentTaskId === id).sort(byOrder);
}
