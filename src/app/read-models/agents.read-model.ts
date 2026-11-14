import { useMemo } from "react";
import { priorityLabel, statusDot as taskStatusDot, statusLabels } from "@/domains/tasks/data/task-config";
import type { Task } from "@/domains/tasks/types/task.types";
import { typeMeta as knowledgeTypeMeta } from "@/domains/knowledge/utils/format";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { typeMeta as memoryTypeMeta } from "@/domains/memory/utils/format";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Agent } from "@/domains/agents/types/agent.types";
import { findProject } from "./projects.read-model";
import { useAgentsStore, useKnowledgeStore, useMemoryStore, useTasksStore } from "./store-access";

/**
 * Agent-facing read model.
 *
 * Agent records reference tasks, knowledge and memory only by id. This seam
 * resolves those ids against the live persisted stores and hands the Agents
 * domain plain, already-labeled view objects — so `domains/agents` never
 * imports another domain, and no data is duplicated.
 *
 * Every collection here reads `arvo:project-registry`, the same canonical
 * document the Agents, Tasks, Knowledge and Memory screens write to. The
 * retired `arvo:tasks|knowledge|memory` flat keys are migration inputs only:
 * reading them here would show ids the registry never held and, because a
 * persisted hook writes what it hydrates, re-materialise those dead keys on
 * every visit.
 */
export interface LinkedTask {
  id: string;
  title: string;
  statusLabel: string;
  statusDot: string;
  priority: string;
  dueDate?: string;
  done: boolean;
  projectId: string;
  projectName: string;
}

export interface LinkedResource {
  id: string;
  title: string;
  typeLabel: string;
  projectId: string;
  projectName: string;
}

const projectNameOf = (id?: string) => (id ? findProject(id)?.name ?? id : "");

function useTasks(): Task[] {
  const [tasks] = useTasksStore();
  return tasks;
}

function useKnowledgeItems(): KnowledgeItem[] {
  const [items] = useKnowledgeStore();
  return items;
}

function useMemoryItems(): MemoryItem[] {
  const [items] = useMemoryStore();
  return items;
}

export function useLinkedTasks(): LinkedTask[] {
  const tasks = useTasks();
  return useMemo(
    () =>
      tasks.map((t) => ({
        id: t.id,
        title: t.title,
        statusLabel: statusLabels[t.status],
        statusDot: taskStatusDot[t.status],
        priority: priorityLabel[t.priority],
        dueDate: t.dueDate,
        done: t.status === "DONE",
        projectId: t.projectId,
        projectName: projectNameOf(t.projectId),
      })),
    [tasks],
  );
}

export function useLinkedKnowledge(): LinkedResource[] {
  const items = useKnowledgeItems();
  return useMemo(
    () =>
      items.map((i) => ({
        id: i.id,
        title: i.title,
        typeLabel: knowledgeTypeMeta[i.type].label,
        projectId: i.projectId,
        projectName: projectNameOf(i.projectId),
      })),
    [items],
  );
}

export function useLinkedMemory(): LinkedResource[] {
  const items = useMemoryItems();
  return useMemo(
    () =>
      items.map((i) => ({
        id: i.id,
        title: i.title,
        typeLabel: memoryTypeMeta[i.type].label,
        projectId: i.projectId,
        projectName: projectNameOf(i.projectId),
      })),
    [items],
  );
}

/** Resolve ids against a collection, keeping the id order; unknown ids drop out. */
export function pickById<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return ids.map((id) => byId.get(id)).filter((i): i is T => !!i);
}

/**
 * The live agent roster for composition surfaces outside the Agents domain
 * (Forge's orchestra, Home). Read-only by contract — configuration writes
 * belong to `domains/agents`.
 *
 * Registry-backed: the roster is `arvo:project-registry`, never the retired
 * `arvo:agents` flat key, so every surface lists the same agents the
 * Agent Center does.
 */
export function useAgentRoster(): Agent[] {
  const [agents] = useAgentsStore();
  return agents;
}

/**
 * Agent identity is re-exported here so composition surfaces get the whole
 * agents contract from one place. The map itself lives in `agent-identity.ts`,
 * which imports no store.
 */
export { agentIdentity, AGENT_GLYPH_LIBRARY } from "./agent-identity";
export type { AgentIdentityView, AgentRoleIdentity } from "./agent-identity";
