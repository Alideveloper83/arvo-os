import { useMemo } from "react";
import { useRegistry } from "@/domains/projects/hooks/useProjectRegistry";
import {
  flattenCollection,
  getRegistry,
  setCollectionNotifying,
} from "@/domains/projects/state/project-registry";
import type { Task } from "@/domains/tasks/types/task.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Agent } from "@/domains/agents/types/agent.types";

/**
 * Raw registry access for application read models.
 *
 * The unified Project Registry is the only persisted source; this module
 * exposes its flattened per-collection views (all project records plus the
 * project-independent and orphan bags) through the stable read-model seam, so
 * composition layers share one hydrating source. Screens never import this
 * file directly — they go through a read model.
 */

/**
 * Typed store hooks — one per entity collection, registry-backed. The setters
 * hand back `void`, so they go through the notifying commit: a write storage
 * refused is reported instead of dropped on the floor.
 */
export function useTasksStore(): [Task[], (updater: (prev: Task[]) => Task[]) => void] {
  const state = useRegistry();
  const items = useMemo(() => flattenCollection(state, "tasks"), [state]);
  return [items, (updater) => { setCollectionNotifying("tasks", updater); }];
}

export function useKnowledgeStore(): [KnowledgeItem[], (updater: (prev: KnowledgeItem[]) => KnowledgeItem[]) => void] {
  const state = useRegistry();
  const items = useMemo(() => flattenCollection(state, "documents"), [state]);
  return [items, (updater) => { setCollectionNotifying("documents", updater); }];
}

export function useMemoryStore(): [MemoryItem[], (updater: (prev: MemoryItem[]) => MemoryItem[]) => void] {
  const state = useRegistry();
  const items = useMemo(() => flattenCollection(state, "memories"), [state]);
  return [items, (updater) => { setCollectionNotifying("memories", updater); }];
}

export function useAgentsStore(): [Agent[], (updater: (prev: Agent[]) => Agent[]) => void] {
  const state = useRegistry();
  const items = useMemo(() => flattenCollection(state, "agents"), [state]);
  return [items, (updater) => { setCollectionNotifying("agents", updater); }];
}

/** Non-hook reads for render-less call sites (command palette previews). */
export function peekTasks(): Task[] {
  return flattenCollection(getRegistry(), "tasks");
}

export function peekKnowledge(): KnowledgeItem[] {
  return flattenCollection(getRegistry(), "documents");
}

export function peekMemory(): MemoryItem[] {
  return flattenCollection(getRegistry(), "memories");
}

export function peekAgents(): Agent[] {
  return flattenCollection(getRegistry(), "agents");
}
