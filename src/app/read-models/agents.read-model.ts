import { useMemo } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { priorityLabel, seedTasks, statusDot as taskStatusDot, statusLabels } from "@/domains/tasks/data/tasks.mock";
import type { Task } from "@/domains/tasks/types/task.types";
import { seedKnowledge } from "@/domains/knowledge/data/knowledge.mock";
import { typeMeta as knowledgeTypeMeta } from "@/domains/knowledge/utils/format";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { seedMemory } from "@/domains/memory/data/memory.mock";
import { typeMeta as memoryTypeMeta } from "@/domains/memory/utils/format";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import { seedAgents } from "@/domains/agents/data/agents.mock";
import type { Agent } from "@/domains/agents/types/agent.types";
import { findProject } from "./projects.read-model";

/**
 * Agent-facing read model.
 *
 * Agent records reference tasks, knowledge and memory only by id. This seam
 * resolves those ids against the live persisted stores and hands the Agents
 * domain plain, already-labeled view objects — so `domains/agents` never
 * imports another domain, and no data is duplicated.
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
  const [tasks] = usePersistedState<Task[]>(storageKeys.tasks.board, seedTasks);
  return tasks;
}

function useKnowledgeItems(): KnowledgeItem[] {
  const [items] = usePersistedState<KnowledgeItem[]>(storageKeys.knowledge.items, seedKnowledge);
  return items;
}

function useMemoryItems(): MemoryItem[] {
  const [items] = usePersistedState<MemoryItem[]>(storageKeys.memory.items, seedMemory);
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
 */
export function useAgentRoster(): Agent[] {
  const [agents] = usePersistedState<Agent[]>(storageKeys.agents.roster, seedAgents);
  return agents;
}
