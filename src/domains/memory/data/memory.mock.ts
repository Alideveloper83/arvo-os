import type { MemoryItem } from "../types/memory.types";

/**
 * Seed for the project-scoped memory system (one flat list; scoped by
 * projectId). Every row belongs to the single demo project, so a freshly
 * created project still opens on the empty state.
 * Lifecycle fields cover every state: ACTIVE, a human-flagged NEEDS_REVIEW,
 * a review-due ACTIVE memory (past `reviewAfter`), and ARCHIVED history.
 */
export const seedMemory: MemoryItem[] = [
  {
    id: "m1", projectId: "p1", type: "FACT", importance: "HIGH", status: "ACTIVE", confidence: "HIGH",
    pinned: true, source: "USER",
    title: "Supabase handles platform authentication",
    content: "This project uses Supabase for authentication. Email plus OAuth providers are the single identity source for every ArVO surface; nothing else issues sessions.",
    tags: ["auth", "architecture"],
    createdAt: "2026-09-28T09:00:00Z", updatedAt: "2026-10-06T05:20:00Z",
    lastConfirmedAt: "2026-10-06T05:20:00Z",
  },
  {
    id: "m2", projectId: "p1", type: "PREFERENCE", importance: "HIGH", status: "ACTIVE", confidence: "HIGH",
    pinned: true, source: "USER",
    title: "Keep the interface minimal and dark",
    content: "Dark-first surfaces, dense but calm layouts. No gradients, no decorative illustrations, no neon effects, and no giant dashboard cards.",
    tags: ["design", "ui"],
    createdAt: "2026-10-02T08:30:00Z", updatedAt: "2026-10-06T03:10:00Z",
    lastConfirmedAt: "2026-10-06T03:10:00Z",
  },
  {
    id: "m3", projectId: "p1", type: "DECISION", importance: "MEDIUM", status: "ACTIVE", confidence: "HIGH",
    pinned: false, source: "USER",
    title: "Production deployment runs on Vercel",
    content: "The frontend deploys to Vercel (preview per branch, production from main). Supabase stays the only hosted backend until the auth cutover is finished.",
    tags: ["deploy", "infra"],
    createdAt: "2026-10-05T07:30:00Z", updatedAt: "2026-10-05T07:30:00Z",
    lastConfirmedAt: "2026-10-05T07:30:00Z",
  },
  {
    id: "m4", projectId: "p1", type: "CONTEXT", importance: "MEDIUM", status: "ACTIVE", confidence: "MEDIUM",
    pinned: false, source: "USER",
    title: "The project is in the MVP phase",
    content: "Local persistence first, backend later. Every surface must be fully usable with no server available, because the demo environment has no guaranteed network.",
    tags: ["product", "scope"],
    createdAt: "2026-10-04T06:00:00Z", updatedAt: "2026-10-05T10:20:00Z",
    lastConfirmedAt: "2026-09-06T08:00:00Z", reviewAfter: "2026-10-05",
  },
  {
    id: "m5", projectId: "p1", type: "LESSON", importance: "MEDIUM", status: "ACTIVE", confidence: "HIGH",
    pinned: false, source: "USER",
    title: "Oversized cards broke mobile usability",
    content: "The first Knowledge screen used large cards and an oversized graph container; on a phone the page became a stack of empty boxes. Compact rows and measured containers are the default now.",
    tags: ["design", "mobile"],
    createdAt: "2026-10-05T04:40:00Z", updatedAt: "2026-10-05T04:40:00Z",
    lastConfirmedAt: "2026-10-05T04:40:00Z",
  },
  {
    id: "m6", projectId: "p1", type: "FACT", importance: "LOW", status: "ACTIVE", confidence: "HIGH",
    pinned: false, source: "USER",
    title: "TanStack Start with file-based routes",
    content: "Routes live in src/routes, feature code in src/domains/<area> (types, state, data, hooks, components), shared primitives in src/shared/ui, and cross-domain reads go through src/app/read-models.",
    tags: ["architecture", "frontend"],
    createdAt: "2026-09-30T08:00:00Z", updatedAt: "2026-10-03T09:00:00Z",
    lastConfirmedAt: "2026-10-03T09:00:00Z",
  },
  {
    id: "m7", projectId: "p1", type: "PREFERENCE", importance: "HIGH", status: "ACTIVE", confidence: "MEDIUM",
    pinned: false, source: "USER",
    title: "Persist through storageKeys, never ad hoc",
    content: "New product surfaces write browser state through the shared storageKeys and the persisted-state hook. No feature declares its own key literal and no Supabase tables until auth lands.",
    tags: ["persistence", "architecture"],
    createdAt: "2026-10-06T06:05:00Z", updatedAt: "2026-10-06T06:05:00Z",
    lastConfirmedAt: "2026-10-06T06:05:00Z",
  },
  {
    id: "m13", projectId: "p1", type: "DECISION", importance: "MEDIUM", status: "NEEDS_REVIEW", confidence: "LOW",
    pinned: false, source: "USER",
    title: "Use Gemini for project AI",
    content: "Gemini was picked as the model behind ArVO's assistant surfaces. That was an early call and has not been revisited since the model landscape moved.",
    tags: ["ai", "model"],
    createdAt: "2026-08-10T09:00:00Z", updatedAt: "2026-08-24T11:00:00Z",
    lastConfirmedAt: "2026-08-24T11:00:00Z", reviewAfter: "2026-09-23",
  },
  {
    id: "m14", projectId: "p1", type: "DECISION", importance: "LOW", status: "ARCHIVED", confidence: "HIGH",
    pinned: false, source: "USER",
    title: "Prototype shipped auth on Firebase",
    content: "The first spike used Firebase Auth. Supabase replaced it before the platform decision above; kept so the migration reasoning is not lost.",
    tags: ["auth", "history"],
    createdAt: "2026-08-02T08:00:00Z", updatedAt: "2026-09-27T10:00:00Z",
    lastConfirmedAt: "2026-09-27T10:00:00Z",
  },
];
