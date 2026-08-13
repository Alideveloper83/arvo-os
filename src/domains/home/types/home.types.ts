export type ActivityKind = "deploy" | "task" | "doc" | "ai" | "project";
export type ActivityBucket = "today" | "yesterday" | "week" | "older";

export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  text: string;
  target: string;
  time: string;
  /** Human-readable timestamp, e.g. "Today • 10:42 AM" */
  stamp?: string;
  bucket?: ActivityBucket;
  detail?: string;
  agent?: string;
  path?: string;
};

export type CommandCenterItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  kind: "ai" | "deploy" | "doc" | "research" | "review";
  agent: string;
  suggested?: { label: string; path?: string };
};

export type InsightTone = "info" | "warn" | "success";
export type InsightItem = { id: string; text: string; tone: InsightTone; path: string };

export type FocusItem = { id: string; title: string; done: boolean; hint: string; path: string };
