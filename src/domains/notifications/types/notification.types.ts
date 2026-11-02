export type NotificationKind = "system" | "project" | "task" | "deploy" | "ai";
export type NotificationSeverity = "critical" | "important" | "info" | "success";
export type NotificationBucket = "today" | "yesterday" | "earlier";

export type Notification = {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  kind: NotificationKind;
  severity: NotificationSeverity;
  bucket?: NotificationBucket;
  actor?: { initials: string; name: string };
  taskCompletion?: { taskId: string; projectId?: string; completedAt: string };
};
