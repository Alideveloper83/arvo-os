import {
  Hammer, Search, FileSignature, GitFork, Bot,
  CheckSquare, BookOpenText, FolderKanban, BrainCircuit,
} from "lucide-react";
import type { ActivityBucket, ActivityDomain } from "@/app/read-models";
import type { InsightTone } from "../types/home.types";

/** Quick-action prompt seeds shown inside the AI composer. */
export const quickActions = [
  { icon: Hammer, label: "Build product", prompt: "Build a product: " },
  { icon: Search, label: "Research", prompt: "Research: " },
  { icon: FileSignature, label: "Generate PRD", prompt: "Generate a PRD for: " },
  { icon: GitFork, label: "Analyze repo", prompt: "Analyze this repo: " },
];

export const toneMap: Record<InsightTone, string> = {
  info: "text-primary bg-primary/10 border-primary/25",
  warn: "text-warning bg-warning/10 border-warning/25",
  success: "text-success bg-success/10 border-success/25",
};

export const bucketLabels: Record<ActivityBucket, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  older: "Earlier",
};

export const timelineIcons: Record<ActivityDomain, typeof Bot> = {
  task: CheckSquare,
  knowledge: BookOpenText,
  memory: BrainCircuit,
  agent: Bot,
  project: FolderKanban,
};

export const timelineTones: Record<ActivityDomain, string> = {
  task: "text-primary bg-primary/10",
  knowledge: "text-muted-foreground bg-muted",
  memory: "text-warning bg-warning/10",
  agent: "text-primary bg-primary/10",
  project: "text-success bg-success/10",
};
