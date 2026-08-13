import type { Lightbulb } from "lucide-react";

export type StageId = "idea" | "planning" | "design" | "development" | "testing" | "deployment" | "monitoring";
export type StageStatus = "done" | "active" | "queued";

export type Stage = {
  id: StageId;
  name: string;
  short: string;
  icon: typeof Lightbulb;
  status: StageStatus;
  progress: number;
  owner: string;
  task: string;
  artifacts: number;
};

export type ActivityEntry = {
  time: string;
  agent: string;
  text: string;
  tone: import("./agent.types").AgentStatus;
};

export type ToolItem = {
  name: string;
  icon: typeof Lightbulb;
  status: "connected" | "disconnected";
  meta: string;
};

export type HealthMetric = { label: string; value: number };

export type MemoryItem = { label: string; count: number; icon: typeof Lightbulb };

export type Recommendation = { id: string; text: string; saved: boolean };

export type ModelOption = { name: string; tag: string; hint: string };
