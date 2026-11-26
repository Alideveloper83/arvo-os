import type { Agent } from "@/domains/agents/types/agent.types";
import type { KnowledgeItem } from "@/domains/knowledge/types/knowledge.types";
import type { MemoryItem } from "@/domains/memory/types/memory.types";
import type { Task } from "@/domains/tasks/types/task.types";
import type { Project } from "../types/project.types";

export interface ProjectRecord extends Project {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
  sprints: unknown[];
  milestones: unknown[];
  integrations: unknown[];
}

export type EntityCollection = "tasks" | "documents" | "memories" | "agents";

export interface OrphanBag {
  tasks: Task[];
  documents: KnowledgeItem[];
  memories: MemoryItem[];
  agents: Agent[];
}

export interface RegistryState {
  version: 2;
  projects: ProjectRecord[];
  universalAgents: Agent[];
  orphans: OrphanBag;
  [field: string]: unknown;
}

export type CollectionItem = {
  tasks: Task;
  documents: KnowledgeItem;
  memories: MemoryItem;
  agents: Agent;
};

/** Functional updater only: a replacement array could carry a stale snapshot. */
export type CollectionUpdater<K extends EntityCollection> =
  (prev: CollectionItem[K][]) => CollectionItem[K][];

export type WriteFailure =
  | "storage"
  | "conflict"
  | "unsupported"
  | "invalid-data"
  | "unsupported-schema"
  | "not-ready"
  | "not-found";

export type WriteResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; reason: WriteFailure };

export type RecoveryReason =
  | "corrupt-destination"
  | "unsupported-destination"
  | "invalid-destination"
  | "corrupt-legacy"
  | "unsupported-legacy"
  | "invalid-legacy"
  | "removed-after-cutover"
  | "marker-corrupt";

export type RegistryStatus =
  | { phase: "checking" }
  | { phase: "ready" }
  | { phase: "reconciliation-required"; source: "unified" | "flat" }
  | { phase: "migrating" }
  | { phase: "migrated" }
  | { phase: "failed"; reason: WriteFailure }
  | { phase: "recovery-required"; reason: RecoveryReason }
  | { phase: "blocked" }
  | { phase: "unsupported" };
