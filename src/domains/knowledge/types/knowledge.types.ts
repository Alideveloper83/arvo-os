import type { LucideIcon } from "lucide-react";

export const KNOWLEDGE_TYPES = ["NOTE", "DOCUMENT", "LINK", "RESEARCH", "DECISION"] as const;
export type KnowledgeType = (typeof KNOWLEDGE_TYPES)[number];

/**
 * Authoritative project-scoped knowledge model. Durable information about a
 * project (requirements, decisions, research, references) — distinct from
 * Memory, which is what ArVO remembers about the user. `source` is the URL
 * for `LINK` items and the origin for research/documents.
 */
export interface KnowledgeItem {
  id: string;
  projectId: string;
  title: string;
  /** Body text: note content, decision text, research findings… */
  content: string;
  type: KnowledgeType;
  /** One-line summary shown on cards; context/reason for decisions. */
  description: string;
  createdAt: string;
  updatedAt: string;
  pinned: boolean;
  tags: string[];
  source?: string;
}

export interface KnowledgeDraft {
  projectId: string;
  title: string;
  type: KnowledgeType;
  content?: string;
  description?: string;
  tags?: string[];
  source?: string;
  pinned?: boolean;
}

export type KnowledgePatch = Partial<Omit<KnowledgeItem, "id" | "projectId" | "createdAt" | "updatedAt">>;

/** Presentation-only types below back the universal `/knowledge` screen. */
export interface KnowledgeCollection {
  name: string;
  icon: LucideIcon;
  count: number;
  active?: boolean;
}

export interface KnowledgeNote {
  title: string;
  excerpt: string;
  tags: string[];
  updated: string;
  starred?: boolean;
}
