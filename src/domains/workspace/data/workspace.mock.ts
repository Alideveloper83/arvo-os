import type { Conversation, MemoryItem, Skill } from "../types/workspace.types";

export const initialConversations: Conversation[] = [
  {
    id: "c1",
    title: "Build Student Budget Tracker MVP with Plaid",
    pinned: true, updatedAt: "2m ago", bucket: "today", model: "Claude Sonnet 4", project: "Student Budget Tracker",
    preview: "Here's a minimal scope for a v1 you could ship in 2 weeks…",
    messages: [
      { id: "m1", role: "user", content: "Help me scope a student budget tracker MVP.", createdAt: "10:02" },
      { id: "m2", role: "assistant", content: "Here's a minimal scope for a v1 you could ship in 2 weeks:\n\n- **Auth**: email + Google\n- **Accounts**: connect via Plaid (sandbox first)\n- **Categories**: 8 defaults, custom add\n- **Insights**: monthly spend, top categories, savings rate\n\nWant me to draft a PRD?", createdAt: "10:02",
        artifact: { id: "a1", type: "document", title: "Student Budget Tracker — PRD v0.1", body: "# Student Budget Tracker — PRD\n\n## Problem\nStudents lack a simple tool to track spending across cash, debit, and Venmo.\n\n## Users\n- Undergrads (18–24)\n- Grad students on stipends\n\n## Goals\n1. Connect accounts in <2 min\n2. Surface overspend in real time\n3. Weekly digest via email\n\n## Non-goals\n- Investing\n- Tax filing\n\n## Milestones\n- Week 1: Auth + Plaid sandbox\n- Week 2: Dashboard + categories\n- Week 3: Digest + polish" } },
    ],
  },
  { id: "c2", title: "Research: AutoGPT vs CrewAI vs LangGraph", pinned: true, updatedAt: "1h ago", bucket: "today", model: "GPT-4o", project: "Arvo Platform", preview: "Compare AutoGPT, CrewAI, and LangGraph.",
    messages: [{ id: "m3", role: "user", content: "Compare AutoGPT, CrewAI, and LangGraph.", createdAt: "09:14" }] },
  { id: "c3", title: "Marketing launch plan — waitlist to 10k users", pinned: false, updatedAt: "3h ago", bucket: "today", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Draft a launch plan for Arvo.",
    messages: [{ id: "m4", role: "user", content: "Draft a launch plan for Arvo.", createdAt: "07:20" }] },
  { id: "c4", title: "SaaS pricing model exploration", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Gemini 1.5 Pro", project: "Arvo Platform", preview: "Compare freemium vs trial vs usage.", messages: [] },
  { id: "c5", title: "Onboarding copy revision pass", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Tighten the 5-step wizard microcopy.", messages: [] },
  { id: "c6", title: "Postgres schema for budgets and categories", pinned: false, updatedAt: "3d ago", bucket: "week", model: "Claude Sonnet 4", project: "Student Budget Tracker", preview: "RLS-aware schema draft.", messages: [] },
  { id: "c7", title: "Competitive teardown — Notion AI", pinned: false, updatedAt: "5d ago", bucket: "week", model: "GPT-4o", project: "Arvo Platform", preview: "Screens, pricing, positioning.", messages: [] },
  { id: "c8", title: "Old brainstorm — naming exercises", pinned: false, updatedAt: "3w ago", bucket: "older", model: "GPT-4o", project: "Arvo Platform", preview: "Domain and vibe checks.", messages: [] },
];

export const initialMemory: MemoryItem[] = [
  { id: "mem1", label: "Role", value: "Founder & full-stack engineer" },
  { id: "mem2", label: "Stack", value: "TanStack Start, Tailwind, Supabase" },
  { id: "mem3", label: "Tone", value: "Direct, concise, no filler" },
  { id: "mem4", label: "Current focus", value: "Shipping Arvo v1 in Q3" },
];

export const initialSkills: Skill[] = [
  { id: "s1", name: "React Expert", description: "Modern React, hooks, RSC", enabled: true },
  { id: "s2", name: "Brand Strategist", description: "Naming, positioning, voice", enabled: true },
  { id: "s3", name: "Research Analyst", description: "Web research with citations", enabled: false },
  { id: "s4", name: "Database Architect", description: "Schema design, RLS, perf", enabled: true },
];

export const aiSuggestions = [
  "Generate PRD",
  "Create Roadmap",
  "Analyze Uploaded File",
  "Research Competitors",
  "Create UI Design",
];
