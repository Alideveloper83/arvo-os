import type { KnowledgeDraft, KnowledgeItem, KnowledgePatch } from "../types/knowledge.types";

export function newKnowledgeId(): string {
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createKnowledge(items: KnowledgeItem[], draft: KnowledgeDraft): KnowledgeItem[] {
  const stamp = new Date().toISOString();
  const item: KnowledgeItem = {
    id: newKnowledgeId(),
    projectId: draft.projectId,
    title: draft.title.trim(),
    content: draft.content?.trim() ?? "",
    type: draft.type,
    description: draft.description?.trim() ?? "",
    createdAt: stamp,
    updatedAt: stamp,
    pinned: draft.pinned ?? false,
    tags: draft.tags ?? [],
    source: draft.source?.trim() || undefined,
  };
  return [item, ...items];
}

export function updateKnowledge(items: KnowledgeItem[], id: string, patch: KnowledgePatch): KnowledgeItem[] {
  const target = items.find((i) => i.id === id);
  if (!target) return items;
  const updated: KnowledgeItem = { ...target, ...patch, updatedAt: new Date().toISOString() };
  return items.map((i) => (i.id === id ? updated : i));
}

export function deleteKnowledge(items: KnowledgeItem[], id: string): KnowledgeItem[] {
  return items.filter((i) => i.id !== id);
}

export function togglePinned(items: KnowledgeItem[], id: string): KnowledgeItem[] {
  return updateKnowledge(items, id, { pinned: !items.find((i) => i.id === id)?.pinned });
}

/** Case-insensitive match across title, description, content and tags. */
export function matchesQuery(item: KnowledgeItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.title.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q) ||
    item.content.toLowerCase().includes(q) ||
    item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

/** Deterministic related items: shared tags first, then same type. No AI, no embeddings. */
export function relatedKnowledge(items: KnowledgeItem[], target: KnowledgeItem, limit = 5): KnowledgeItem[] {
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
