import { useMemo } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { seedMemory } from "../data/memory.mock";
import {
  confirmMemory,
  createMemory,
  deleteMemory,
  getImportantMemories,
  getMemorySummary,
  getProjectMemories,
  getReviewDueMemories,
  normalizeMemory,
  setArchived,
  togglePinned,
  updateMemory,
} from "../state/memory-store";
import type { MemoryDraft, MemoryItem, MemoryPatch, MemorySummary } from "../types/memory.types";

export interface MemoryBoard {
  /** Memories of this project only, newest change first, all lifecycle states. */
  items: MemoryItem[];
  /** Pinned or high-importance non-archived memories of this project, weighted first. */
  important: MemoryItem[];
  /** Non-archived memories awaiting human confirmation. */
  reviewDue: MemoryItem[];
  summary: MemorySummary;
  create: (draft: MemoryDraft) => void;
  update: (id: string, patch: MemoryPatch) => void;
  remove: (id: string) => void;
  togglePin: (id: string) => void;
  confirm: (id: string) => void;
  archive: (id: string) => void;
  restore: (id: string) => void;
}

export function useMemory(projectId: string): MemoryBoard {
  const [stored, setItems] = usePersistedState<MemoryItem[]>(storageKeys.memory.items, seedMemory);

  // Rows persisted before the lifecycle fields existed get defaults at read
  // time, so one stored list migrates without a second key or a backend.
  const items = useMemo(() => normalizeMemory(stored), [stored]);

  const scoped = useMemo(() => getProjectMemories(items, projectId), [items, projectId]);
  const important = useMemo(() => getImportantMemories(items, projectId), [items, projectId]);
  const reviewDue = useMemo(() => getReviewDueMemories(items, projectId), [items, projectId]);
  const summary = useMemo(() => getMemorySummary(items, projectId), [items, projectId]);

  return useMemo(() => ({
    items: scoped,
    important,
    reviewDue,
    summary,
    create: (draft: MemoryDraft) => setItems((prev) => createMemory(normalizeMemory(prev), draft)),
    update: (id: string, patch: MemoryPatch) => setItems((prev) => updateMemory(normalizeMemory(prev), id, patch)),
    remove: (id: string) => setItems((prev) => deleteMemory(prev, id)),
    togglePin: (id: string) => setItems((prev) => togglePinned(normalizeMemory(prev), id)),
    confirm: (id: string) => setItems((prev) => confirmMemory(normalizeMemory(prev), id)),
    archive: (id: string) => setItems((prev) => setArchived(normalizeMemory(prev), id, true)),
    restore: (id: string) => setItems((prev) => setArchived(normalizeMemory(prev), id, false)),
  }), [scoped, important, reviewDue, summary, setItems]);
}

/** Every persisted memory across all projects — the global Memory hub's read surface. */
export function useAllMemory(): MemoryItem[] {
  const [stored] = usePersistedState<MemoryItem[]>(storageKeys.memory.items, seedMemory);
  return useMemo(() => normalizeMemory(stored), [stored]);
}
