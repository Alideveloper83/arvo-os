import { BookOpen, Bookmark, FileText, Lightbulb, Star } from "lucide-react";
import type { KnowledgeCollection, KnowledgeItem, KnowledgeNote } from "../types/knowledge.types";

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

/** Seed for the project-scoped knowledge system (one flat list; scoped by projectId). */
export const seedKnowledge: KnowledgeItem[] = [
  {
    id: "k1", projectId: "p1", type: "NOTE", title: "Architecture Overview",
    description: "How the Arvo OS frontend is organized.",
    content: "TanStack Start with file-based routes under src/routes. Feature code lives in src/domains/<area> (types, state, data, hooks, components). Shared primitives in src/shared/ui, browser storage behind src/infrastructure/persistence. Cross-domain reads go through src/app/read-models.",
    tags: ["architecture", "frontend"], pinned: true,
    createdAt: "2026-09-18T10:00:00Z", updatedAt: "2026-10-06T07:30:00Z",
  },
  {
    id: "k2", projectId: "p1", type: "DOCUMENT", title: "Product Requirements v2",
    description: "Core requirements for the ArVO platform.",
    content: "1) Project-first workspace with per-project tasks, knowledge and memory. 2) Agent runs are observable: timeline, diffs, logs. 3) Forge generates apps that stay editable. 4) Everything persists locally before any backend exists.",
    tags: ["product", "requirements"], pinned: true, source: "docs/prd-v2.md",
    createdAt: "2026-09-21T09:00:00Z", updatedAt: "2026-10-05T16:20:00Z",
  },
  {
    id: "k3", projectId: "p1", type: "DECISION", title: "Use Supabase for platform authentication",
    description: "Context: legal requires per-account audit trails; local-only auth blocks the team features on the roadmap.",
    content: "Adopt Supabase Auth (email + OAuth providers) as the single identity source for all ArVO surfaces. Frontend keeps localStorage persistence for mock-era features until the auth cutover.",
    tags: ["auth", "architecture"], pinned: false,
    createdAt: "2026-09-28T14:00:00Z", updatedAt: "2026-10-02T11:05:00Z",
  },
  {
    id: "k4", projectId: "p1", type: "RESEARCH", title: "Onboarding flow teardowns",
    description: "Where competitors lose first-run users.",
    content: "Linear reaches value in ~40s (invite → issue). Notion needs template choice before any value. Raycast skips setup entirely. Takeaway: default workspace must be usable with zero decisions; move template choice behind first task.",
    tags: ["growth", "ux"], pinned: false, source: "Notion team workspace",
    createdAt: "2026-09-30T08:45:00Z", updatedAt: "2026-10-01T13:15:00Z",
  },
  {
    id: "k5", projectId: "p1", type: "LINK", title: "Design workspace (Figma)",
    description: "Component library + latest dark-mode boards.",
    content: "",
    tags: ["design"], pinned: false, source: "https://figma.com/arvo-design-system",
    createdAt: "2026-09-19T12:00:00Z", updatedAt: "2026-09-19T12:00:00Z",
  },
  {
    id: "k6", projectId: "p1", type: "NOTE", title: "Weekly sync 2026-10-05",
    description: "Decisions and follow-ups from the platform sync.",
    content: "Knowledge ships before agents read it (retrieval is a later phase). Tasks drawer width locked at 420–460px. Follow-up: audit legacy static screens still pointing at mock collections.",
    tags: ["meetings"], pinned: false,
    createdAt: "2026-10-05T10:00:00Z", updatedAt: "2026-10-05T10:58:00Z",
  },
  {
    id: "k7", projectId: "p2", type: "DECISION", title: "Budget math stays client-side",
    description: "Context: offline-first usage on campus wifi; no PII leaves the device.",
    content: "All aggregation (category totals, forecasts) runs in the browser with DuckDB-WASM. The backend only syncs encrypted snapshots.",
    tags: ["architecture", "privacy"], pinned: true,
    createdAt: "2026-09-25T15:30:00Z", updatedAt: "2026-10-04T09:10:00Z",
  },
  {
    id: "k8", projectId: "p2", type: "RESEARCH", title: "Plaid sandbox limits",
    description: "Rate limits and fixture accounts for the sandbox we wire next.",
    content: "Sandbox: 500 req/h, no real institutions, deterministic link events. Connections expire after 30 days — refresh job needed before demo week.",
    tags: ["payments", "integration"], pinned: false, source: "https://plaid.com/docs/sandbox",
    createdAt: "2026-10-01T10:20:00Z", updatedAt: "2026-10-03T17:40:00Z",
  },
  {
    id: "k9", projectId: "p3", type: "RESEARCH", title: "Retention benchmarks for exam prep",
    description: "D7/D30 numbers across the four reference apps.",
    content: "D7 22–31%, D30 9–14%. Apps with streak mechanics retain ~1.8x at D30. Study-plan nudges beat generic reminders 2:1.",
    tags: ["growth"], pinned: false, source: "Competitor telemetry report",
    createdAt: "2026-09-29T09:00:00Z", updatedAt: "2026-09-30T12:00:00Z",
  },
];
