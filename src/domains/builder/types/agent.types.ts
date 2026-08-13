import type { Brain } from "lucide-react";

export type AgentStatus = "thinking" | "working" | "waiting" | "blocked" | "completed" | "idle";

export type Agent = {
  name: string;
  role: string;
  icon: typeof Brain;
  status: AgentStatus;
  objective: string;
  task: string;
  progress: number;
};
