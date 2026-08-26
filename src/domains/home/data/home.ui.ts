import {
  Hammer, Search, FileSignature, GitFork, Bot, Rocket, BookOpen, PenLine,
  GitBranch, CheckSquare, FileText, FolderKanban,
} from "lucide-react";
import type { ActivityBucket, ActivityKind } from "@/app/read-models";
import type { CommandCenterItem, InsightTone } from "../types/home.types";

/** Quick-action prompt seeds shown inside the AI composer. */
export const quickActions = [
  { icon: Hammer, label: "Build product", prompt: "Build a product: " },
  { icon: Search, label: "Research", prompt: "Research: " },
  { icon: FileSignature, label: "Generate PRD", prompt: "Generate a PRD for: " },
  { icon: GitFork, label: "Analyze repo", prompt: "Analyze this repo: " },
];

export const ccKindMap: Record<CommandCenterItem["kind"], { Icon: typeof Bot; tone: string }> = {
  ai: { Icon: Bot, tone: "text-primary bg-primary/10" },
  deploy: { Icon: Rocket, tone: "text-success bg-success/10" },
  doc: { Icon: BookOpen, tone: "text-muted-foreground bg-muted" },
  research: { Icon: Search, tone: "text-warning bg-warning/10" },
  review: { Icon: PenLine, tone: "text-primary bg-primary/10" },
};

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

export const timelineIcons: Record<ActivityKind, typeof Bot> = {
  deploy: GitBranch,
  task: CheckSquare,
  doc: FileText,
  ai: Bot,
  project: FolderKanban,
};

export const timelineTones: Record<ActivityKind, string> = {
  deploy: "text-success bg-success/10",
  task: "text-primary bg-primary/10",
  doc: "text-muted-foreground bg-muted",
  ai: "text-primary bg-primary/10",
  project: "text-warning bg-warning/10",
};
