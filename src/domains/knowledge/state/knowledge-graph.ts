import type { KnowledgeItem, KnowledgeType } from "../types/knowledge.types";
import { matchesQuery } from "./knowledge-store";
import { typeMeta } from "../utils/format";

export const CORE_KEY = "core";

export interface GraphNode {
  key: string;
  /** Display label: capitalised tag or pluralised type. */
  label: string;
  kind: "tag" | "type";
  type?: KnowledgeType;
  itemIds: string[];
  /** Number of knowledge sources behind the concept — drives node weight. */
  count: number;
  x: number;
  y: number;
  r: number;
}

export type EdgeKind = "hub" | "shared" | "type";

export interface GraphEdge {
  a: string;
  b: string;
  kind: EdgeKind;
  weight: number;
}

export interface KnowledgeGraph {
  core: { x: number; y: number; r: number; sources: number };
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Keys directly connected to each key (including CORE_KEY on both sides). */
  neighbors: Map<string, Set<string>>;
  summary: { sources: number; concepts: number; types: number };
}

/** Stable per-label jitter so the ring looks organic but never re-lays-out on render. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Tags are stored lowercased; concepts read like topics, not like keys. */
function conceptLabel(tag: string): string {
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

/** Readable concept budget for a given drawing width. */
export function conceptBudget(width: number): number {
  if (width < 420) return 5;
  if (width < 560) return 6;
  if (width < 660) return 7;
  return 8;
}

const MAX_RELATION_EDGES = 8;

interface Candidate {
  key: string;
  label: string;
  kind: "tag" | "type";
  type?: KnowledgeType;
  itemIds: string[];
  count: number;
}

/**
 * Deterministic concept graph for the Knowledge Core: multi-source tags first,
 * then multi-source types, then the remaining topics up to the width budget.
 * Same items + same box in → same nodes, edges and coordinates out.
 */
export function deriveKnowledgeGraph(items: KnowledgeItem[], box: { width: number; height: number }): KnowledgeGraph {
  const tagMap = new Map<string, string[]>();
  const typeMap = new Map<KnowledgeType, string[]>();
  for (const item of items) {
    for (const tag of item.tags) {
      const list = tagMap.get(tag);
      if (list) list.push(item.id);
      else tagMap.set(tag, [item.id]);
    }
    const tList = typeMap.get(item.type);
    if (tList) tList.push(item.id);
    else typeMap.set(item.type, [item.id]);
  }

  const tagCandidates: Candidate[] = [...tagMap.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([tag, itemIds]) => ({
      key: `tag:${tag}`,
      label: conceptLabel(tag),
      kind: "tag",
      itemIds,
      count: itemIds.length,
    }));
  const typeCandidates: Candidate[] = [...typeMap.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([type, itemIds]) => ({
      key: `type:${type}`,
      label: typeMeta[type].plural,
      kind: "type",
      type,
      itemIds,
      count: itemIds.length,
    }));

  const budget = Math.max(4, Math.min(8, conceptBudget(box.width)));
  const strong = [
    ...tagCandidates.filter((c) => c.count >= 2),
    ...typeCandidates.filter((c) => c.count >= 2),
  ];
  const weak = [
    ...tagCandidates.filter((c) => c.count < 2),
    ...typeCandidates.filter((c) => c.count < 2),
  ];
  const picked = [...strong, ...weak].slice(0, Math.max(budget, Math.min(10, strong.length)));

  const cx = box.width / 2;
  const cy = box.height / 2;
  const ringRx = Math.max(96, box.width / 2 - 62);
  const ringRy = Math.max(56, box.height / 2 - 34);
  const nodes: GraphNode[] = picked.map((c, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / picked.length;
    const jitter = 0.9 + (hash(c.key) % 18) / 100;
    const x = Math.min(box.width - 54, Math.max(54, cx + Math.cos(angle) * ringRx * jitter));
    const y = Math.min(box.height - 40, Math.max(34, cy + Math.sin(angle) * ringRy * jitter));
    return { ...c, x, y, r: Math.min(17, 9 + Math.round(2.6 * Math.sqrt(c.count))) };
  });

  const core = { x: cx, y: cy, r: 34, sources: items.length };
  const edges: GraphEdge[] = nodes.map((n) => ({ a: CORE_KEY, b: n.key, kind: "hub" as EdgeKind, weight: 1 }));

  const sharedItems = (a: GraphNode, b: GraphNode) => {
    const setB = new Set(b.itemIds);
    return a.itemIds.reduce((n, id) => n + (setB.has(id) ? 1 : 0), 0);
  };
  const typeOf = (itemIds: string[]) => new Set(itemIds.map((id) => items.find((i) => i.id === id)?.type).filter(Boolean));
  const sharedTypes = (a: GraphNode, b: GraphNode) => {
    const setB = typeOf(b.itemIds);
    let n = 0;
    for (const t of typeOf(a.itemIds)) if (setB.has(t)) n++;
    return n;
  };

  const relations: GraphEdge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      if (!a || !b) continue;
      const shared = sharedItems(a, b);
      if (shared > 0) {
        relations.push({ a: a.key, b: b.key, kind: "shared", weight: shared });
        continue;
      }
      const types = sharedTypes(a, b);
      if (types > 0) relations.push({ a: a.key, b: b.key, kind: "type", weight: types });
    }
  }
  relations
    .sort((x, y) => y.weight - x.weight || kindRank(x.kind) - kindRank(y.kind) || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
    .slice(0, MAX_RELATION_EDGES)
    .forEach((e) => edges.push(e));

  const neighbors = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    neighbors.get(a)?.add(b);
  };
  for (const e of edges) {
    link(e.a, e.b);
    link(e.b, e.a);
  }

  return {
    core,
    nodes,
    edges,
    neighbors,
    summary: { sources: items.length, concepts: nodes.length, types: typeMap.size },
  };
}

function kindRank(kind: EdgeKind): number {
  return kind === "shared" ? 0 : kind === "type" ? 1 : 2;
}

/**
 * Concepts a search term touches: by label or through one of its sources.
 * Returns null when the query is empty so callers can skip the muting state.
 */
export function matchingConcepts(
  nodes: GraphNode[],
  query: string,
  byId: Map<string, KnowledgeItem>,
): Set<string> | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const keys = new Set<string>();
  for (const node of nodes) {
    if (node.label.toLowerCase().includes(q)) {
      keys.add(node.key);
      continue;
    }
    const hit = node.itemIds.some((id) => {
      const item = byId.get(id);
      return item ? matchesQuery(item, q) : false;
    });
    if (hit) keys.add(node.key);
  }
  return keys;
}
