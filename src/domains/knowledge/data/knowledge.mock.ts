import { BookOpen, Bookmark, FileText, Lightbulb, Star } from "lucide-react";
import type { KnowledgeCollection, KnowledgeNote } from "../types/knowledge.types";

export const knowledgeCollections: KnowledgeCollection[] = [
  { name: "All notes", icon: FileText, count: 142, active: true },
  { name: "Starred", icon: Star, count: 18 },
  { name: "Bookmarks", icon: Bookmark, count: 64 },
  { name: "Ideas", icon: Lightbulb, count: 27 },
  { name: "Reading list", icon: BookOpen, count: 33 },
];

export const knowledgeTags = ["#ai", "#design", "#research", "#strategy", "#engineering", "#products"];

export const knowledgeNotes: KnowledgeNote[] = [
  { title: "Multi-agent orchestration patterns", excerpt: "Notes on planner/executor splits, hierarchical agents, and tool routing strategies...", tags: ["ai", "research"], updated: "2h ago", starred: true },
  { title: "Q3 product strategy", excerpt: "Three bets: knowledge graph, agent marketplace, mobile capture. Focus on retention before...", tags: ["strategy", "products"], updated: "Yesterday" },
  { title: "Design system principles", excerpt: "1. Clarity over cleverness. 2. Density when it earns it. 3. Motion serves meaning...", tags: ["design"], updated: "2d ago", starred: true },
  { title: "Reading: 'The Mom Test'", excerpt: "Key insight: ask about the past, not the future. Talk about specifics, not opinions...", tags: ["research"], updated: "3d ago" },
  { title: "Agent SDK architecture", excerpt: "Three layers: transport, runtime, tools. Each agent compiles to a state machine with...", tags: ["engineering", "ai"], updated: "5d ago" },
  { title: "Onboarding teardowns", excerpt: "Linear: 4 steps. Notion: 7 steps. Raycast: 0 steps (just open it)...", tags: ["design", "products"], updated: "1w ago" },
];
