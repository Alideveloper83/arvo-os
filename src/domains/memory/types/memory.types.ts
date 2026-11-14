import type { ProjectOwnedRecord, UserOwnedRecord } from "@/shared/types/record-contract";

export const MEMORY_TYPES = ["FACT", "PREFERENCE", "DECISION", "CONTEXT", "LESSON"] as const;
export type MemoryType = (typeof MEMORY_TYPES)[number];

export const MEMORY_IMPORTANCES = ["LOW", "MEDIUM", "HIGH"] as const;
export type MemoryImportance = (typeof MEMORY_IMPORTANCES)[number];

export const MEMORY_SOURCES = ["USER", "AGENT", "SYSTEM"] as const;
export type MemorySource = (typeof MEMORY_SOURCES)[number];

/** Lifecycle: usable, awaiting confirmation, or retained-but-inactive. */
export const MEMORY_STATUSES = ["ACTIVE", "NEEDS_REVIEW", "ARCHIVED"] as const;
export type MemoryStatus = (typeof MEMORY_STATUSES)[number];

/** How much weight the memory carries. Prepared for future agent-written memories. */
export const MEMORY_CONFIDENCES = ["HIGH", "MEDIUM", "LOW"] as const;
export type MemoryConfidence = (typeof MEMORY_CONFIDENCES)[number];

/**
 * Authoritative project memory model. Memory is what ArVO should retain while
 * working on a project (facts, preferences, decisions, context, lessons) —
 * distinct from Knowledge, which is the information and sources behind it, and
 * from Tasks, which are actions to perform. `source` records who created the
 * memory; only `USER` is creatable from the UI today.
 */
export interface MemoryItem {
  id: string;
  origin?: import("@/shared/types/record-contract").RecordOrigin;
  projectId: string;
  title: string;
  /** The remembered statement itself — one paragraph, plain text. */
  content: string;
  type: MemoryType;
  importance: MemoryImportance;
  status: MemoryStatus;
  confidence: MemoryConfidence;
  pinned: boolean;
  source: MemorySource;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  /** ISO stamp of the last human confirmation; absent means never confirmed. */
  lastConfirmedAt?: string;
  /** ISO date (`YYYY-MM-DD`); an ACTIVE memory past this date is review-due. */
  reviewAfter?: string;
}

/** Production memory contract; source and lifecycle remain domain fields. */
export type MemoryRecord = MemoryItem & UserOwnedRecord & ProjectOwnedRecord;

export interface MemoryDraft {
  projectId: string;
  title: string;
  content: string;
  type: MemoryType;
  importance?: MemoryImportance;
  confidence?: MemoryConfidence;
  pinned?: boolean;
  source?: MemorySource;
  tags?: string[];
  reviewAfter?: string;
}

export type MemoryPatch = Partial<Omit<MemoryItem, "id" | "projectId" | "createdAt" | "updatedAt">>;

/** One change to project memory, derived from an item's real timestamps. */
export interface MemoryEvent {
  id: string;
  kind: "added" | "updated";
  at: string;
  item: MemoryItem;
}

/** Inline header summary, all counts derived from real project data. */
export interface MemorySummary {
  total: number;
  important: number;
  decisions: number;
  needsReview: number;
  archived: number;
}
