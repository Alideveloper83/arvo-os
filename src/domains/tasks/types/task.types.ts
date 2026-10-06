export const TASK_STATUSES = ["BACKLOG", "TODO", "IN_PROGRESS", "REVIEW", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/**
 * Authoritative task model for the whole app. One level of subtasks is
 * expressed via `parentTaskId` (a task whose parent is set must never be a
 * parent itself). `order` is relative to the task's status column.
 */
export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Initials of the assignee, matching the avatar surfaces used today. */
  assigneeId?: string;
  /** ISO date (`YYYY-MM-DD`); absent means no due date. */
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  order: number;
  parentTaskId?: string;
}

export interface TaskDraft {
  projectId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  dueDate?: string;
  parentTaskId?: string;
}

export type TaskPatch = Partial<Omit<Task, "id" | "createdAt" | "order">>;
