import type { AgentStatus } from "../types/agent.types";

/**
 * Role glyph + colour identity moved to `app/read-models/agents.read-model.ts`
 * (`agentIdentity`) so Home, project Overview, the directory and the detail
 * sheet all read one map instead of a domain-private copy. What stays here is
 * the agent's own status presentation.
 */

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
