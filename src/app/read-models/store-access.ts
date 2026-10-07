import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { seedTasks } from "@/domains/tasks/data/tasks.mock";
import type { Task } from "@/domains/tasks/types/task.types";
import { seedKnowledge } from "@/domains/knowledge/data/knowledge.mock";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import { seedMemory } from "@/domains/memory/data/memory.mock";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import { seedAgents } from "@/domains/agents/data/agents.mock";
import type { Agent } from "@/domains/agents/types/agent.types";

/**
 * Raw persisted-store access for application read models.
 *
 * Read models are the sanctioned seam between domains; this module centralizes
 * the "reach into a domain's persisted store" part so composition layers
 * (activity, projects snapshots, home) share one hydrating source instead of
 * each re-declaring the storage contract. Screens never import this file
 * directly — they go through a read model.
 */
export function useTasksStore(): [Task[], (updater: (prev: Task[]) => Task[]) => void] {
  return usePersistedState<Task[]>(storageKeys.tasks.board, seedTasks);
}

export function useKnowledgeStore(): [KnowledgeItem[], (updater: (prev: KnowledgeItem[]) => KnowledgeItem[]) => void] {
  return usePersistedState<KnowledgeItem[]>(storageKeys.knowledge.items, seedKnowledge);
}

export function useMemoryStore(): [MemoryItem[], (updater: (prev: MemoryItem[]) => MemoryItem[]) => void] {
  return usePersistedState<MemoryItem[]>(storageKeys.memory.items, seedMemory);
}

export function useAgentsStore(): [Agent[], (updater: (prev: Agent[]) => Agent[]) => void] {
  return usePersistedState<Agent[]>(storageKeys.agents.roster, seedAgents);
}

/**
 * Non-hook reads for render-less call sites (command palette previews).
 * Falls back to the seed on the server or before hydration, exactly like
 * `usePersistedState` does.
 */
export function peekTasks(): Task[] {
  return readJSON<Task[]>(storageKeys.tasks.board, seedTasks);
}

export function peekKnowledge(): KnowledgeItem[] {
  return readJSON<KnowledgeItem[]>(storageKeys.knowledge.items, seedKnowledge);
}

export function peekMemory(): MemoryItem[] {
  return readJSON<MemoryItem[]>(storageKeys.memory.items, seedMemory);
}

export function peekAgents(): Agent[] {
  return readJSON<Agent[]>(storageKeys.agents.roster, seedAgents);
}
