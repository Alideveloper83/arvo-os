import type { UserOwnedRecord } from "@/shared/types/record-contract";

export type NotificationKind = "system" | "project" | "task" | "deploy" | "ai";
export type NotificationSeverity = "critical" | "important" | "info" | "success";
export type NotificationBucket = "today" | "yesterday" | "earlier";

export type Notification = {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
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


/**
 * Production notification contract. Display `time`, `bucket`, and `read` are
 * compatibility fields; durable notifications use timestamps and readAt.
 */
export type NotificationRecord = Omit<Notification, "time" | "bucket" | "read"> & UserOwnedRecord & {
  readAt?: string;
  sourceType?: string;
  sourceId?: string;
};
