import {
  CheckSquare, BookOpenText, FolderKanban, Bot, BrainCircuit,
} from "lucide-react";
import type { ActivityBucket, ActivityDomain } from "@/app/read-models";

export const bucketLabels: Record<ActivityBucket, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  older: "Earlier",
};

export const feedIcons: Record<ActivityDomain, typeof Bot> = {
  task: CheckSquare,
  knowledge: BookOpenText,
  memory: BrainCircuit,
  agent: Bot,
  project: FolderKanban,
};

export const feedTones: Record<ActivityDomain, string> = {
  task: "text-primary bg-primary/10",
  knowledge: "text-muted-foreground bg-muted",
  memory: "text-warning bg-warning/10",
  agent: "text-primary bg-primary/10",
  project: "text-success bg-success/10",
};

export const domainLabels: Record<ActivityDomain, string> = {
  task: "Tasks",
  knowledge: "Knowledge",
  memory: "Memory",
  agent: "Agents",
  project: "Projects",
};
