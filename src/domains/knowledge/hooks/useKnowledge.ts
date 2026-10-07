import { useMemo } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { seedKnowledge } from "../data/knowledge.mock";
import {
  createKnowledge,
  deleteKnowledge,
  togglePinned,
  updateKnowledge,
} from "../state/knowledge-store";
import type { KnowledgeDraft, KnowledgeItem, KnowledgePatch } from "../types/knowledge.types";

export interface KnowledgeBoard {
  /** Items of this project only, newest update first. */
  items: KnowledgeItem[];
  create: (draft: KnowledgeDraft) => void;
  update: (id: string, patch: KnowledgePatch) => void;
  remove: (id: string) => void;
  togglePin: (id: string) => void;
}

export function useKnowledge(projectId: string): KnowledgeBoard {
  const [items, setItems] = usePersistedState<KnowledgeItem[]>(storageKeys.knowledge.items, seedKnowledge);

  const scoped = useMemo(
    () =>
      items
        .filter((i) => i.projectId === projectId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [items, projectId],
  );

  return useMemo(() => ({
    items: scoped,
    create: (draft: KnowledgeDraft) => setItems((prev) => createKnowledge(prev, draft)),
    update: (id: string, patch: KnowledgePatch) => setItems((prev) => updateKnowledge(prev, id, patch)),
    remove: (id: string) => setItems((prev) => deleteKnowledge(prev, id)),
    togglePin: (id: string) => setItems((prev) => togglePinned(prev, id)),
  }), [scoped, setItems]);
}

/** Every persisted knowledge item across all projects — the global center's read surface. */
export function useAllKnowledge(): KnowledgeItem[] {
  const [items] = usePersistedState<KnowledgeItem[]>(storageKeys.knowledge.items, seedKnowledge);
  return items;
}
