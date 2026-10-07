import { useMemo } from "react";
import type { Project } from "@/domains/projects";
import { getProjects, findProject as findStoredProject } from "@/domains/projects/state/project-store";
import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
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

const active = () => getProjects().filter((p) => !p.archived);

/** Shapes project data for the Home dashboard's two project rails. */
export function getProjectSummaries(): ProjectSummaries {
  const recent = active();
  const pinned = recent.filter((p) => p.pinned);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = [...recent]
    .sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1))
    .slice(0, 8);
  return { continueWorking, recentlyOpened };
}

/** Portfolio counts and pins, used by the Profile screen. */
export function getProjectStats(): ProjectStats {
  return { total: getProjects().length, pinned: active().filter((p) => p.pinned) };
}

/**
 * Every project for search surfaces (global search, command palette). Archived
 * projects are included on purpose — they stay findable by name.
 */
export function getProjectDirectory(limit?: number): Project[] {
  const projects = getProjects();
  return limit == null ? projects : projects.slice(0, limit);
}

/** Single project lookup, used by `/projects/$id` route metadata. */
export function findProject(id: string): Project | undefined {
  return findStoredProject(id);
}

export function useProjectSummaries(): ProjectSummaries {
  return useMemo(() => getProjectSummaries(), []);
}

export function useProjectStats(): ProjectStats {
  return useMemo(() => getProjectStats(), []);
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
  const events = scoped
    .flatMap((a) => a.activity.map((e) => ({ ...e, agent: a.name })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const pm = memory.filter((m) => m.projectId === id);
  return {
    project,
    tasksTotal: pt.length,
    tasksDone: done,
    tasksOpen: pt.length - done,
    progress: pt.length ? Math.round((done / pt.length) * 100) : null,
    currentTask: inProgress?.title,
    agentsActive: scoped.filter((a) => a.status === "active").length,
    agentsTotal: scoped.length,
    knowledgeCount: knowledge.filter((k) => k.projectId === id).length,
    memoryActive: pm.filter((m) => m.status !== "ARCHIVED").length,
    memoryNeedsReview: pm.filter((m) => m.status === "NEEDS_REVIEW").length,
    lastAgentActivity: events[0],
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
  const [tasks] = useTasksStore();
  const [knowledge] = useKnowledgeStore();
  const [memory] = useMemoryStore();
  const [agents] = useAgentsStore();

  return useMemo(
    () => getProjects().map((project) => buildProjectSnapshot(project, { tasks, knowledge, memory, agents })),
    [tasks, knowledge, memory, agents],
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
