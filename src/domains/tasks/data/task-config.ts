import type { TaskPriority, TaskStatus } from "../types/task.types";

export const statusLabels: Record<TaskStatus, string> = { BACKLOG: "Backlog", TODO: "To Do", IN_PROGRESS: "In Progress", REVIEW: "Review", DONE: "Done" };
export const priorityColor: Record<TaskPriority, string> = { LOW: "text-muted-foreground", MEDIUM: "text-warning/90", HIGH: "text-destructive/80", URGENT: "text-destructive" };
export const priorityLabel: Record<TaskPriority, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", URGENT: "Urgent" };
export const priorityRank: Record<TaskPriority, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, URGENT: 3 };
export const statusDot: Record<TaskStatus, string> = { BACKLOG: "bg-muted-foreground/30", TODO: "bg-muted-foreground/60", IN_PROGRESS: "bg-warning", REVIEW: "bg-primary/70", DONE: "bg-success" };
