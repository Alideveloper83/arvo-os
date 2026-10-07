import {
  BarChart3, ClipboardList, Code2, Palette, PenLine, Rocket, Search, ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { AgentIconKey, AgentRole, AgentStatus } from "../types/agent.types";

/** Identity glyphs — one restrained stroke icon per specialist family. */
export const agentIcons: Record<AgentIconKey, { Icon: LucideIcon; label: string }> = {
  clipboard: { Icon: ClipboardList, label: "Plan" },
  code: { Icon: Code2, label: "Build" },
  search: { Icon: Search, label: "Research" },
  palette: { Icon: Palette, label: "Design" },
  pen: { Icon: PenLine, label: "Write" },
  shield: { Icon: ShieldCheck, label: "Test" },
  chart: { Icon: BarChart3, label: "Analyze" },
  rocket: { Icon: Rocket, label: "Ship" },
};

/** Restrained semantic accent — applied to small labels, dots and rails only. */
export const roleMeta: Record<AgentRole, { accent: string; dot: string; defaultIcon: AgentIconKey }> = {
  Management: { accent: "text-primary/90", dot: "bg-primary/80", defaultIcon: "clipboard" },
  Development: { accent: "text-secondary-foreground/80", dot: "bg-muted-foreground/50", defaultIcon: "code" },
  Research: { accent: "text-success/90", dot: "bg-success/70", defaultIcon: "search" },
  Design: { accent: "text-warning/90", dot: "bg-warning/70", defaultIcon: "palette" },
  Writing: { accent: "text-muted-foreground", dot: "bg-muted-foreground/40", defaultIcon: "pen" },
  QA: { accent: "text-destructive/80", dot: "bg-destructive/60", defaultIcon: "shield" },
};

export const statusMeta: Record<AgentStatus, { label: string; dot: string; text: string; live?: boolean }> = {
  active: { label: "Active", dot: "bg-success", text: "text-success/90", live: true },
  idle: { label: "Idle", dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
  paused: { label: "Paused", dot: "bg-warning/80", text: "text-warning/90" },
  draft: { label: "Draft", dot: "border border-muted-foreground/60 bg-transparent", text: "text-muted-foreground/80" },
};

export const CAPABILITY_LIBRARY = [
  "Research", "Analysis", "Summarization", "Source tracing",
  "Planning", "Coordination", "Reporting", "Estimation",
  "Implementation", "Code review", "Debugging", "Testing",
  "UI design", "Design systems", "Prototyping",
  "Drafting", "Editing", "Documentation",
  "Test planning", "Regression", "Accessibility audit",
] as const;

export const SKILL_LIBRARY = [
  "Web Research", "Document Analysis", "Code Analysis", "Test Generation",
  "Roadmap Planning", "Status Reporting", "UI Review", "Release Notes",
  "Data Summaries",
] as const;

/** Shared time helpers — re-exported so existing agent imports keep working. */
export { timeAgo, formatStamp } from "@/shared/utils/time";
