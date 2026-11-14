import { useMemo } from "react";
import { useMemoriesCollection } from "@/domains/projects";
import {
  confirmMemory,
  createMemory,
  deleteMemory,
  getImportantMemories,
  getMemorySummary,
  getProjectMemories,
  getReviewDueMemories,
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
  create: (draft: MemoryDraft) => Promise<boolean>;
  update: (id: string, patch: MemoryPatch) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  togglePin: (id: string) => Promise<boolean>;
  confirm: (id: string) => Promise<boolean>;
  archive: (id: string) => Promise<boolean>;
  restore: (id: string) => Promise<boolean>;
}

export function useMemory(projectId: string): MemoryBoard {
  // The registry normalizes lifecycle fields at adoption, so stored rows are
  // already complete here.
  const [items, setItems] = useMemoriesCollection();

  const scoped = useMemo(() => getProjectMemories(items, projectId), [items, projectId]);
  const important = useMemo(() => getImportantMemories(items, projectId), [items, projectId]);
  const reviewDue = useMemo(() => getReviewDueMemories(items, projectId), [items, projectId]);
  const summary = useMemo(() => getMemorySummary(items, projectId), [items, projectId]);

  return useMemo(() => ({
    items: scoped,
    important,
    reviewDue,
    summary,
    create: (draft: MemoryDraft) => setItems((prev) => createMemory(prev, draft)),
    update: (id: string, patch: MemoryPatch) => setItems((prev) => updateMemory(prev, id, patch)),
    remove: (id: string) => setItems((prev) => deleteMemory(prev, id)),
    togglePin: (id: string) => setItems((prev) => togglePinned(prev, id)),
    confirm: (id: string) => setItems((prev) => confirmMemory(prev, id)),
    archive: (id: string) => setItems((prev) => setArchived(prev, id, true)),
    restore: (id: string) => setItems((prev) => setArchived(prev, id, false)),
  }), [scoped, important, reviewDue, summary, setItems]);
}
