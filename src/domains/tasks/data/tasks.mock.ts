import type { Task, TaskPriority, TaskStatus } from "../types/task.types";

export const statusLabels: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
};

export const priorityColor: Record<TaskPriority, string> = {
  LOW: "text-muted-foreground",
  MEDIUM: "text-warning/90",
  HIGH: "text-destructive/80",
  URGENT: "text-destructive",
};

export const priorityLabel: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const priorityRank: Record<TaskPriority, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  URGENT: 3,
};

export const statusDot: Record<TaskStatus, string> = {
  BACKLOG: "bg-muted-foreground/30",
  TODO: "bg-muted-foreground/60",
  IN_PROGRESS: "bg-warning",
  REVIEW: "bg-primary/70",
  DONE: "bg-success",
};

const stamp = "2026-10-01T09:00:00.000Z";

/**
 * Seed board for the one demo project (p1). Ids stay as they were when the
 * board also seeded the retired demo projects, so stored records, assignments
 * and QA fixtures that name `t1`–`t12` keep resolving to the same task.
 */
export const seedTasks: Task[] = [
  { id: "t1", projectId: "p1", title: "Research vector DB providers", description: "", status: "BACKLOG", priority: "LOW", assigneeId: "JS", dueDate: "2026-10-12", createdAt: stamp, updatedAt: stamp, completedAt: null, order: 0 },
  { id: "t3", projectId: "p1", title: "Draft public API spec", description: "", status: "TODO", priority: "MEDIUM", assigneeId: "AK", dueDate: "2026-10-15", createdAt: stamp, updatedAt: stamp, completedAt: null, order: 0 },
  { id: "t5", projectId: "p1", title: "Build sidebar nav component", description: "Collapsible icon rail + mobile sheet.", status: "IN_PROGRESS", priority: "HIGH", assigneeId: "AK", dueDate: "2026-10-06", createdAt: stamp, updatedAt: stamp, completedAt: null, order: 0 },
  { id: "t6", projectId: "p1", title: "Wire up project routes", description: "", status: "IN_PROGRESS", priority: "HIGH", assigneeId: "AK", dueDate: "2026-10-06", createdAt: stamp, updatedAt: stamp, completedAt: null, order: 1, parentTaskId: "t5" },
  { id: "t7", projectId: "p1", title: "Add nav active states", description: "", status: "BACKLOG", priority: "MEDIUM", assigneeId: "AK", createdAt: stamp, updatedAt: stamp, completedAt: null, order: 2, parentTaskId: "t5" },
  { id: "t11", projectId: "p1", title: "Set up design tokens", description: "", status: "DONE", priority: "HIGH", assigneeId: "AK", dueDate: "2026-10-01", createdAt: stamp, updatedAt: stamp, completedAt: stamp, order: 0 },
  { id: "t12", projectId: "p1", title: "Wire up auth pages", description: "", status: "DONE", priority: "MEDIUM", assigneeId: "AK", dueDate: "2026-10-01", createdAt: stamp, updatedAt: stamp, completedAt: stamp, order: 1 },
];
