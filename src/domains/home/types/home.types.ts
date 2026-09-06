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
