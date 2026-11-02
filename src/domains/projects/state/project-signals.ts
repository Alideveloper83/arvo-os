import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { needsReview } from "@/domains/memory/state/memory-store";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Task } from "@/domains/tasks/types/task.types";
import type { Project, ProjectHealth, ProjectStage } from "../types/project.types";

/**
 * Project assessments — health, stage, the resume line, recency.
 *
 * `Project` still carries `health`, `stage`, `resumeAction`, `progress`,
 * `currentTask`, `eta`, `velocity`, `updatedAt` and `lastOpened`, but nothing
 * writes them after creation: a project created as "Discovery / Continue setup"
 * would read that way forever, whatever happened on its board. They remain part
 * of the persisted document (and the migration input) only. Every surface that
 * shows an assessment must read the values derived here instead, through
 * `ProjectSnapshot`.
 *
 * The rules are deliberately narrow: each branch names a condition a user can
 * verify on the board, and no branch implies an action ArVO cannot perform
 * (there is no build, deploy or research engine behind these screens).
 */

/** The project's own work. Universal agents are excluded on purpose: they act
 *  in every project, so one paused universal agent is not this board's problem. */
export type ProjectSignals = {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
};

/** `0` for a missing or unparseable stamp, so `Math.max` never poisons a run. */
function stamp(value?: string | null): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}

const isOpen = (task: Task) => task.status !== "DONE";
const today = () => new Date().toISOString().slice(0, 10);

/**
 * `null` means "no verdict available" — an archived project or an empty one has
 * nothing to assess, and printing Healthy for either would be an invention.
 */
export function deriveProjectHealth(
  project: Pick<Project, "archived">,
  { tasks, memories, agents }: ProjectSignals,
): ProjectHealth | null {
  if (project.archived) return null;
  if (!tasks.length && !memories.length && !agents.length) return null;
  const open = tasks.filter(isOpen);
  if (open.some((t) => t.dueDate && t.dueDate < today())) return "risk";
  if (open.some((t) => t.status === "REVIEW")) return "attention";
  if (memories.some(needsReview)) return "attention";
  if (agents.some((a) => a.status === "paused")) return "attention";
  return "healthy";
}

export function deriveProjectStage(
  project: Pick<Project, "archived">,
  tasks: Task[],
): ProjectStage {
  if (project.archived) return "Paused";
  if (!tasks.length) return "Discovery";
  const done = tasks.filter((t) => !isOpen(t)).length;
  if (done === tasks.length) return "Complete";
  if (tasks.some((t) => t.status === "REVIEW")) return "Reviewing";
  return done > 0 ? "Building" : "Planning";
}

/** What the user can actually do next on this board. */
export function deriveResumeAction(
  project: Pick<Project, "archived">,
  tasks: Task[],
): string {
  if (project.archived) return "Archived — reopen to continue";
  if (!tasks.length) return "Nothing tracked yet";
  const open = tasks.filter(isOpen);
  if (!open.length) return "Board is clear";
  if (open.some((t) => t.status === "IN_PROGRESS")) return "Continue the task in progress";
  const review = open.filter((t) => t.status === "REVIEW").length;
  if (review) return `${review} task${review > 1 ? "s" : ""} awaiting review`;
  return "Pick up the next task";
}

/** Newest timestamp the record really carries, or null when nothing is dated. */
export function deriveLastTouchedAt(
  project: Pick<Project, "createdAt">,
  { tasks, documents, memories, agents }: ProjectSignals,
): string | null {
  let max = stamp(project.createdAt);
  for (const t of tasks) max = Math.max(max, stamp(t.updatedAt), stamp(t.completedAt));
  for (const d of documents) max = Math.max(max, stamp(d.updatedAt));
  for (const m of memories) max = Math.max(max, stamp(m.updatedAt));
  for (const a of agents) for (const e of a.activity) max = Math.max(max, stamp(e.at));
  return max ? new Date(max).toISOString() : null;
}
