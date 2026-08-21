import type { LucideIcon } from "lucide-react";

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
