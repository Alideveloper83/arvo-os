import type {
  MemoryDraft,
  MemoryEvent,
  MemoryImportance,
  MemoryItem,
  MemoryPatch,
  MemorySummary,
  MemoryType,
} from "../types/memory.types";

/** Days a confirmed memory stays trusted before it becomes review-due again. */
const REVIEW_WINDOW_DAYS = 30;

export function newMemoryId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Fill lifecycle fields for rows persisted before status/confidence existed,
 * so one stored list can migrate without a backend or a second key.
 */
export function normalizeMemory(items: unknown): MemoryItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((i): i is MemoryItem => !!i && typeof (i as MemoryItem).id === "string")
    .map((i) => ({
      ...i,
      status: i.status ?? "ACTIVE",
      confidence: i.confidence ?? "MEDIUM",
      lastConfirmedAt: i.lastConfirmedAt ?? i.updatedAt,
    }));
}

function addDaysISO(stamp: string, days: number): string {
  const d = new Date(stamp);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createMemory(items: MemoryItem[], draft: MemoryDraft): MemoryItem[] {
  const stamp = new Date().toISOString();
  const item: MemoryItem = {
    id: newMemoryId(),
    origin: "user",
    projectId: draft.projectId,
    title: draft.title.trim(),
    content: draft.content.trim(),
    type: draft.type,
    importance: draft.importance ?? "MEDIUM",
    status: "ACTIVE",
    confidence: draft.confidence ?? "MEDIUM",
    pinned: draft.pinned ?? false,
    source: draft.source ?? "USER",
    tags: draft.tags ?? [],
    createdAt: stamp,
    updatedAt: stamp,
    // Adding a memory by hand is itself a confirmation.
    lastConfirmedAt: stamp,
    reviewAfter: draft.reviewAfter || undefined,
  };
  return [item, ...items];
}

export function updateMemory(items: MemoryItem[], id: string, patch: MemoryPatch): MemoryItem[] {
  const target = items.find((i) => i.id === id);
  if (!target) return items;
  const updated: MemoryItem = { ...target, ...patch, updatedAt: new Date().toISOString() };
  return items.map((i) => (i.id === id ? updated : i));
}

/**
 * Reassign a memory to another project: the recovery path for memories orphaned
 * by a project delete. Kept separate from `updateMemory`, whose patch type
 * deliberately cannot move items between projects.
 */
export function assignMemory(items: MemoryItem[], id: string, projectId: string): MemoryItem[] {
  const target = items.find((i) => i.id === id);
  if (!target || target.projectId === projectId) return items;
  return items.map((i) => (i.id === id ? { ...i, projectId, updatedAt: new Date().toISOString() } : i));
}

export function deleteMemory(items: MemoryItem[], id: string): MemoryItem[] {
  return items.filter((i) => i.id !== id);
}

/**
 * Pin state is metadata, not a content change, so it deliberately leaves
 * `updatedAt` alone — otherwise pinning would rewrite memory history.
 */
export function togglePinned(items: MemoryItem[], id: string): MemoryItem[] {
  return items.map((i) => (i.id === id ? { ...i, pinned: !i.pinned } : i));
}

/**
 * Confirming is lifecycle metadata too: it stamps `lastConfirmedAt`, returns
 * the memory to ACTIVE, and pushes an existing review date one window ahead.
 */
export function confirmMemory(items: MemoryItem[], id: string): MemoryItem[] {
  const now = new Date().toISOString();
  return items.map((i) =>
    i.id === id
      ? { ...i, status: "ACTIVE", lastConfirmedAt: now, reviewAfter: i.reviewAfter ? addDaysISO(now, REVIEW_WINDOW_DAYS) : i.reviewAfter }
      : i,
  );
}

/** Archive/restore keep `updatedAt` untouched — the memory itself did not change. */
export function setArchived(items: MemoryItem[], id: string, archived: boolean): MemoryItem[] {
  return items.map((i) =>
    i.id === id ? { ...i, status: i.status === "ARCHIVED" && !archived ? "ACTIVE" : archived ? "ARCHIVED" : i.status } : i,
  );
}

/** Explicitly flagged, or still ACTIVE with a review date that has arrived. */
export function needsReview(item: MemoryItem): boolean {
  if (item.status === "NEEDS_REVIEW") return true;
  return item.status === "ACTIVE" && !!item.reviewAfter && item.reviewAfter <= new Date().toISOString().slice(0, 10);
}

/** A memory matters when it is pinned or high-importance; archived never counts. */
export function isImportant(item: MemoryItem): boolean {
  return item.status !== "ARCHIVED" && (item.pinned || item.importance === "HIGH");
}

export const isActive = (item: MemoryItem): boolean => item.status !== "ARCHIVED";

/** Case-insensitive match across title, content and tags. */
export function matchesQuery(item: MemoryItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.title.toLowerCase().includes(q) ||
    item.content.toLowerCase().includes(q) ||
    item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

const RANK: Record<MemoryImportance, number> = { HIGH: 2, MEDIUM: 1, LOW: 0 };

/** Newest change first — the ordering every memory list and read model uses. */
export function sortMemories(items: MemoryItem[]): MemoryItem[] {
  return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Important Memories ordering: pinned and high-importance lead, then recency. */
export function importantMemories(items: MemoryItem[]): MemoryItem[] {
  const weight = (i: MemoryItem) => (i.pinned ? 2 : 0) + RANK[i.importance];
  return items
    .filter(isImportant)
    .sort((a, b) => weight(b) - weight(a) || b.updatedAt.localeCompare(a.updatedAt));
}

/** Deterministic related memories: shared tags first, then the same type. No AI, no embeddings. */
export function relatedMemory(items: MemoryItem[], target: MemoryItem, limit = 5): MemoryItem[] {
  const tags = new Set(target.tags);
  return items
    .filter((i) => i.id !== target.id)
    .map((i) => ({
      item: i,
      score: i.tags.reduce((n, t) => n + (tags.has(t) ? 2 : 0), 0) + (i.type === target.type ? 1 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.updatedAt.localeCompare(a.item.updatedAt))
    .slice(0, limit)
    .map((x) => x.item);
}

/**
 * Memory timeline events, derived only from real `createdAt` / `updatedAt`
 * stamps — an item that was never edited contributes a single event.
 */
export function memoryEvents(items: MemoryItem[], limit = 8): MemoryEvent[] {
  const events: MemoryEvent[] = [];
  for (const item of items) {
    events.push({ id: `${item.id}-added`, kind: "added", at: item.createdAt, item });
    if (item.updatedAt !== item.createdAt) {
      events.push({ id: `${item.id}-updated`, kind: "updated", at: item.updatedAt, item });
    }
  }
  return events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

/*
 * Read operations the future Agent layer consumes. Pure over the persisted
 * list, so they stay usable outside React (`memoryEvents(getProjectMemories(all, id))`).
 */
export const getProjectMemories = (items: MemoryItem[], projectId: string): MemoryItem[] =>
  sortMemories(items.filter((i) => i.projectId === projectId));

export const getImportantMemories = (items: MemoryItem[], projectId: string): MemoryItem[] =>
  importantMemories(getProjectMemories(items, projectId));

export const getMemoriesByType = (items: MemoryItem[], projectId: string, type: MemoryType): MemoryItem[] =>
  getProjectMemories(items, projectId).filter((i) => i.type === type);

export const searchMemories = (items: MemoryItem[], projectId: string, query: string): MemoryItem[] =>
  getProjectMemories(items, projectId).filter((i) => matchesQuery(i, query));

export const getReviewDueMemories = (items: MemoryItem[], projectId: string): MemoryItem[] =>
  getProjectMemories(items, projectId).filter(needsReview);

/** Inline summary numbers under the header, derived from real project data. */
export function getMemorySummary(items: MemoryItem[], projectId: string): MemorySummary {
  const scoped = getProjectMemories(items, projectId);
  const active = scoped.filter(isActive);
  return {
    total: active.length,
    important: importantMemories(scoped).length,
    decisions: active.filter((i) => i.type === "DECISION").length,
    needsReview: active.filter(needsReview).length,
    archived: scoped.length - active.length,
  };
}
