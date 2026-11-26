import { useMemo, useSyncExternalStore } from "react";
import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Task } from "@/domains/tasks/types/task.types";
import {
  flattenCollection,
  getRegistry,
  getServerRegistry,
  setCollectionNotifying,
  subscribeRegistrySnapshot,
  type CollectionUpdater,
  type EntityCollection,
  type ProjectRecord,
  type RegistryState,
} from "../state/project-registry";

/**
 * React bindings for the unified Project Registry — the single source for all
 * project data. Every project page reads its record and sub-entity collections
 * through these hooks; nothing loads project state independently.
 */

export function useRegistry(): RegistryState {
  return useSyncExternalStore(subscribeRegistrySnapshot, getRegistry, getServerRegistry);
}

/** The full project record (meta + embedded collections) for one project. */
export function useProjectRegistry(projectId: string): ProjectRecord | undefined {
  const state = useRegistry();
  return useMemo(
    () => state.projects.find((project) => project.id === projectId),
    [state, projectId],
  );
}

function useCollectionView<K extends EntityCollection, T>(
  col: K,
): [T[], (updater: CollectionUpdater<K>) => Promise<boolean>] {
  const state = useRegistry();
  const items = useMemo(() => flattenCollection(state, col) as unknown as T[], [state, col]);
  const setItems = useMemo(
    () => async (updater: CollectionUpdater<K>) => {
      return (await setCollectionNotifying(col, updater)).ok;
    },
    [col],
  );
  return [items, setItems];
}

/** All tasks across every project record plus the orphan bag (global view). */
export function useTasksCollection(): [Task[], (updater: CollectionUpdater<"tasks">) => Promise<boolean>] {
  return useCollectionView<"tasks", Task>("tasks");
}

/** All knowledge items ("documents") across every project plus orphans. */
export function useDocumentsCollection(): [KnowledgeItem[], (updater: CollectionUpdater<"documents">) => Promise<boolean>] {
  return useCollectionView<"documents", KnowledgeItem>("documents");
}

/** All memories across every project plus orphans. */
export function useMemoriesCollection(): [MemoryItem[], (updater: CollectionUpdater<"memories">) => Promise<boolean>] {
  return useCollectionView<"memories", MemoryItem>("memories");
}

/** Project agents + universal agents + orphaned agents — the full roster. */
export function useAgentsCollection(): [Agent[], (updater: CollectionUpdater<"agents">) => Promise<boolean>] {
  return useCollectionView<"agents", Agent>("agents");
}
