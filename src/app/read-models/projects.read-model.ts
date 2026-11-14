import { useMemo } from "react";
import type { Project, ProjectHealth, ProjectStage } from "@/domains/projects";
import {
  deriveLastTouchedAt,
  deriveProjectHealth,
  deriveProjectStage,
  deriveResumeAction,
} from "@/domains/projects/state/project-signals";
import { useProjects } from "@/domains/projects/hooks/useProjects";
import { getProjects, findProject as findStoredProject } from "@/domains/projects/state/project-store";
import { retiredDemoSeeds } from "@/domains/projects/state/project-registry";
import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { needsReview } from "@/domains/memory/state/memory-store";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Task } from "@/domains/tasks/types/task.types";
import {
  peekAgents,
  peekKnowledge,
  peekMemory,
  peekTasks,
  useAgentsStore,
  useKnowledgeStore,
  useMemoryStore,
  useTasksStore,
} from "./store-access";

/**
 * Application-level read model for projects.
 *
 * Anything outside the projects domain — the Home dashboard, the Profile
 * screen, the app shell's search, the command palette, route metadata — reads
 * project data from here instead of reaching into the domain's dataset. The
 * domain owns the model and the data; this module owns the selections the rest
 * of the application needs.
 */
export type { Project };

export type ProjectSummaries = {
  continueWorking: Project[];
  recentlyOpened: Project[];
};

export type ProjectStats = {
  total: number;
  pinned: Project[];
};

const active = (projects: Project[]) => projects.filter((p) => !p.archived);

/** Pure derivations shared by the non-hook getters and the reactive hooks. */
function summariesFrom(projects: Project[]): ProjectSummaries {
  const recent = active(projects);
  const pinned = recent.filter((p) => p.pinned);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = [...recent]
    .sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1))
    .slice(0, 8);
  return { continueWorking, recentlyOpened };
}

function statsFrom(projects: Project[]): ProjectStats {
  return { total: projects.length, pinned: active(projects).filter((p) => p.pinned) };
}

/** Shapes project data for the Home dashboard's two project rails. */
export function getProjectSummaries(): ProjectSummaries {
  return summariesFrom(getProjects());
}

/** Portfolio counts and pins, used by the Profile screen. */
export function getProjectStats(): ProjectStats {
  return statsFrom(getProjects());
}

/**
 * Every project for search surfaces (global search, command palette). Archived
 * projects are included on purpose — they stay findable by name.
 */
export function getProjectDirectory(limit?: number): Project[] {
  const projects = getProjects();
  return limit == null ? projects : projects.slice(0, limit);
}

/** The reactive directory for a scope picker or name lookup that must track renames. */
export function useProjectDirectory(): Project[] {
  return useProjects();
}

/**
 * Projects a *new* conversation may be assigned to: the live ones.
 *
 * `getProjectDirectory` deliberately includes archived projects so search can
 * still find them by name; that is the wrong set for an assignment control.
 * An archived project must never be offered as a destination and must never be
 * reached by automatic detection, while the chats already belonging to it keep
 * their stored association untouched.
 */
export function useAssignableProjects(): Project[] {
  const projects = useProjects();
  return useMemo(() => projects.filter((p) => !p.archived), [projects]);
}

/** Single project lookup, used by `/projects/$id` route metadata. */
export function findProject(id: string): Project | undefined {
  return findStoredProject(id);
}

/**
 * Reverse lookup for records that carry a project *name* and need an id — the
 * conversation registry backfills its demo chats through here rather than
 * reaching into the projects domain.
 */
export function projectIdForName(name: string): string | undefined {
  return getProjects().find((project) => project.name === name)?.id;
}

/**
 * Context-Aware Project Routing: which project, if any, a prompt names. The rule
 * is a project-identity question, so the projects domain owns it; it is exposed
 * here because Home may not reach into another domain's internals for it.
 * Pure and deterministic — it returns a candidate id, never an assignment.
 */
export { suggestProject } from "@/domains/projects/utils/project-intent";

/**
 * Demo projects retired from the seed set. The conversation registry needs them
 * to prune sample chats it adopted before the retirement; it is a frozen list,
 * not live project data.
 */
export function retiredProjectSeeds(): {
  readonly projectIds: readonly string[];
  readonly projectNames: readonly string[];
} {
  return retiredDemoSeeds();
}

export function useProjectSummaries(): ProjectSummaries {
  const projects = useProjects();
  return useMemo(() => summariesFrom(projects), [projects]);
}
export function useProjectStats(): ProjectStats {
  const projects = useProjects();
  return useMemo(() => statsFrom(projects), [projects]);
}

/**
 * A project plus the real counts derived from the Task, Agents, Knowledge and
 * Memory stores. This is the single composition behind Home's "Continue
 * working" cards and the Project Overview — no screen may keep decorative
 * counters of its own.
 */
export interface ProjectSnapshot {
  project: Project;
  tasksTotal: number;
  tasksDone: number;
  tasksOpen: number;
  /** Derived completion; null when the project has no tasks yet. */
  progress: number | null;
  /** Title of a task currently in progress, if any. */
  currentTask?: string;
  agentsActive: number;
  agentsTotal: number;
  knowledgeCount: number;
  memoryActive: number;
  memoryNeedsReview: number;
  /** Latest agent configuration activity affecting this project (incl. universal agents). */
  lastAgentActivity?: { text: string; at: string; agent: string };
  /** Assessment derived from the board; null when there is nothing to assess. */
  health: ProjectHealth | null;
  stage: ProjectStage;
  resumeAction: string;
  /** Newest timestamp the record really carries, or null when nothing is dated. */
  lastTouchedAt: string | null;
}

function scopedAgentsFor(projectId: string, agents: Agent[]): Agent[] {
  return agents.filter((a) => a.projectId === projectId || a.scope === "universal");
}

/** Pure derivation shared by the hook and non-hook (palette/MCP) call sites. */
export function buildProjectSnapshot(
  project: Project,
  stores: { tasks: Task[]; knowledge: KnowledgeItem[]; memory: MemoryItem[]; agents: Agent[] },
): ProjectSnapshot {
  const { tasks, knowledge, memory, agents } = stores;
  const id = project.id;
  const pt = tasks.filter((t) => t.projectId === id);
  const done = pt.filter((t) => t.status === "DONE").length;
  const inProgress = pt.find((t) => t.status === "IN_PROGRESS");
  const scoped = scopedAgentsFor(id, agents);
  // Health assesses this board, so the universal agents that also serve it are
  // left out — their paused state is not this project's problem.
  const owned = agents.filter((a) => a.projectId === id);
  const events = scoped
    .flatMap((a) => a.activity.map((e) => ({ ...e, agent: a.name })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const pm = memory.filter((m) => m.projectId === id);
  const pk = knowledge.filter((k) => k.projectId === id);
  // Every signal is scoped to this project: another project's document is not
  // this project's newest change and must not move its verdict or its recency.
  const signals = { tasks: pt, documents: pk, memories: pm, agents: owned };
  return {
    project,
    tasksTotal: pt.length,
    tasksDone: done,
    tasksOpen: pt.length - done,
    progress: pt.length ? Math.round((done / pt.length) * 100) : null,
    currentTask: inProgress?.title,
    agentsActive: scoped.filter((a) => a.status === "active").length,
    agentsTotal: scoped.length,
    knowledgeCount: pk.length,
    memoryActive: pm.filter((m) => m.status !== "ARCHIVED").length,
    memoryNeedsReview: pm.filter(needsReview).length,
    lastAgentActivity: events[0],
    health: deriveProjectHealth(project, signals),
    stage: deriveProjectStage(project, pt),
    resumeAction: deriveResumeAction(project, pt),
    lastTouchedAt: deriveLastTouchedAt(project, signals),
  };
}

/** Non-hook variant for render-less call sites (command palette previews). */
export function projectSnapshotFor(project: Project): ProjectSnapshot {
  return buildProjectSnapshot(project, {
    tasks: peekTasks(),
    knowledge: peekKnowledge(),
    memory: peekMemory(),
    agents: peekAgents(),
  });
}

export function useProjectSnapshots(): ProjectSnapshot[] {
  const projects = useProjects();
  const [tasks] = useTasksStore();
  const [knowledge] = useKnowledgeStore();
  const [memory] = useMemoryStore();
  const [agents] = useAgentsStore();

  return useMemo(
    () => projects.map((project) => buildProjectSnapshot(project, { tasks, knowledge, memory, agents })),
    [projects, tasks, knowledge, memory, agents],
  );
}

export function useProjectSnapshot(projectId: string): ProjectSnapshot | undefined {
  const snapshots = useProjectSnapshots();
  return useMemo(() => snapshots.find((s) => s.project.id === projectId), [snapshots, projectId]);
}

/** The real task board rows for one project — Tasks is the single source of truth. */
export function useProjectTasks(projectId: string): Task[] {
  const [tasks] = useTasksStore();
  return useMemo(() => tasks.filter((t) => t.projectId === projectId), [tasks, projectId]);
}

/** The project's knowledge base: pinned first, then most recently touched. */
export function useProjectKnowledge(projectId: string): KnowledgeItem[] {
  const [knowledge] = useKnowledgeStore();
  return useMemo(
    () =>
      knowledge
        .filter((k) => k.projectId === projectId)
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
        ),
    [knowledge, projectId],
  );
}

/** The project's live memories (archived excluded), most recently updated first. */
export function useProjectMemory(projectId: string): MemoryItem[] {
  const [memory] = useMemoryStore();
  return useMemo(
    () =>
      memory
        .filter((m) => m.projectId === projectId && m.status !== "ARCHIVED")
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    [memory, projectId],
  );
}

/** Agents scoped to a project — its own plus universal ones — for composition surfaces. */
export function useProjectAgents(projectId: string): Agent[] {
  const [agents] = useAgentsStore();
  return useMemo(() => scopedAgentsFor(projectId, agents), [agents, projectId]);
}
