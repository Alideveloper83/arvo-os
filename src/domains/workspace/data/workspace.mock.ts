import type { Conversation, MemoryItem, Skill } from "../types/workspace.types";
import type { LucideIcon } from "lucide-react";
import {
  Wand2, Search as SearchIcon, ClipboardList, Palette, Bug, Eye, Rocket, Sparkles,
  Layout, Database, Code as CodeIcon, Compass, BookOpen, FileText, Target, ListChecks,
  Image as ImageIcon, RefreshCw, HeartPulse, Server, Braces, CheckCircle2,
} from "lucide-react";
import type { AiMode, AiModeConfig, Agent, TimelineEvent, ResourceItem, HealthMetric, SlashCommand } from "../types/workspace.types";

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

export const MODELS = ["Claude Sonnet 4", "GPT-4o", "Gemini 1.5 Pro", "Llama 3.1 405B"];

export const AI_MODES: AiModeConfig[] = [
  { id: "build",      label: "Build",      hint: "Ship code + UI",         icon: Wand2,   tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe the product you want to build…" },
  { id: "research",   label: "Research",   hint: "Web + citations",        icon: SearchIcon, tone: "bg-warning/15 text-warning border-warning/30",
    placeholder: "What should I investigate?" },
  { id: "plan",       label: "Plan",       hint: "Roadmap + tasks",        icon: ClipboardList, tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe your idea…" },
  { id: "design",     label: "Design",     hint: "UI + design system",     icon: Palette, tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe the interface you want…" },
  { id: "debug",      label: "Debug",      hint: "Diagnose + fix",         icon: Bug,     tone: "bg-destructive/15 text-destructive border-destructive/30",
    placeholder: "Paste the error or explain the issue…" },
  { id: "review",     label: "Review",     hint: "Critique + audit",       icon: Eye,     tone: "bg-warning/15 text-warning border-warning/30",
    placeholder: "What should I review?" },
  { id: "deploy",     label: "Deploy",     hint: "Ship to production",     icon: Rocket,  tone: "bg-success/15 text-success border-success/30",
    placeholder: "Describe your deployment target…" },
  { id: "brainstorm", label: "Brainstorm", hint: "Explore ideas",          icon: Sparkles, tone: "bg-muted text-foreground border-border",
    placeholder: "Start with a rough idea…" },
];

export const SLASH_COMMANDS: SlashCommand[] = [
  { cmd: "/prd",       label: "Generate PRD" },
  { cmd: "/research",  label: "Research a topic" },
  { cmd: "/design",    label: "Design a screen" },
  { cmd: "/schema",    label: "Draft DB schema" },
  { cmd: "/deploy",    label: "Prepare deployment" },
];

export const BASE_AGENTS: Agent[] = [
  { id: "pm",  name: "Product Manager",  role: "Requirements", status: "idle" },
  { id: "ui",  name: "UI Designer",      role: "Interface",    status: "idle" },
  { id: "fe",  name: "Frontend Engineer",role: "Components",   status: "idle" },
  { id: "be",  name: "Backend Engineer", role: "APIs & data",  status: "idle" },
  { id: "rs",  name: "Research Agent",   role: "Web + docs",   status: "idle" },
  { id: "qa",  name: "QA Reviewer",      role: "Audit",        status: "idle" },
];

export const EMPTY_CHAT_PROMPTS: Record<AiMode, { icon: LucideIcon; text: string }[]> = {
  build:      [{ icon: Wand2, text: "Build a Student Budget Tracker MVP" }, { icon: Layout, text: "Scaffold a SaaS dashboard" }, { icon: Database, text: "Wire auth and database" }, { icon: CodeIcon, text: "Generate reusable components" }],
  research:   [{ icon: SearchIcon, text: "Compare top 5 AI agent frameworks" }, { icon: Compass, text: "Analyze pricing for AI IDEs" }, { icon: BookOpen, text: "Summarize a doc I upload" }, { icon: FileText, text: "Find sources on RLS best practices" }],
  plan:       [{ icon: ClipboardList, text: "Draft a 6-week roadmap" }, { icon: Target, text: "Break MVP into milestones" }, { icon: ListChecks, text: "Turn ideas into tasks" }, { icon: Wand2, text: "Prioritize this backlog" }],
  design:     [{ icon: Palette, text: "Design a hero section" }, { icon: Layout, text: "Sketch dashboard layout" }, { icon: ImageIcon, text: "Propose a design system" }, { icon: Sparkles, text: "Refine visual hierarchy" }],
  debug:      [{ icon: Bug, text: "Diagnose this stack trace" }, { icon: CodeIcon, text: "Fix a hydration mismatch" }, { icon: SearchIcon, text: "Find the root cause" }, { icon: RefreshCw, text: "Suggest a repro test" }],
  review:     [{ icon: Eye, text: "Audit a PR summary" }, { icon: ListChecks, text: "Review this PRD" }, { icon: FileText, text: "Critique copy for tone" }, { icon: HeartPulse, text: "Check accessibility" }],
  deploy:     [{ icon: Rocket, text: "Prepare production checklist" }, { icon: Server, text: "Configure edge runtime" }, { icon: Braces, text: "Set env vars for staging" }, { icon: CheckCircle2, text: "Pre-flight release checks" }],
  brainstorm: [{ icon: Sparkles, text: "Product names for an AI OS" }, { icon: Wand2, text: "New feature directions" }, { icon: Compass, text: "Explore adjacent markets" }, { icon: Palette, text: "Wild UI experiments" }],
};

export const RESOURCES: ResourceItem[] = [
  { name: "PRD — Student Budget Tracker",   type: "PRD",           icon: FileText },
  { name: "Research — AI agent frameworks", type: "Research",      icon: SearchIcon },
  { name: "Design Brief v0.2",              type: "Design Brief",  icon: Palette },
  { name: "Database Schema — budgets.sql",  type: "Schema",        icon: Database },
  { name: "API Docs — arvo-core",           type: "API Docs",      icon: Braces },
  { name: "Wireframes — dashboard.fig",     type: "Wireframes",    icon: Layout },
  { name: "Brand Assets — logos.zip",       type: "Brand Assets",  icon: ImageIcon },
];

export const TIMELINE: TimelineEvent[] = [
  { time: "10:24", agent: "Product Manager",   action: "Generated PRD",           status: "done",    bucket: "today" },
  { time: "10:37", agent: "UI Designer",       action: "Completed Design Brief",  status: "done",    bucket: "today" },
  { time: "10:45", agent: "Frontend Engineer", action: "Generating Components…",  status: "working", bucket: "today" },
  { time: "11:02", agent: "QA Reviewer",       action: "Queued audit pass",       status: "queued",  bucket: "today" },
  { time: "17:14", agent: "Research Agent",    action: "Compiled competitor scan",status: "done",    bucket: "yesterday" },
  { time: "09:22", agent: "Backend Engineer",  action: "Wired Plaid sandbox",     status: "done",    bucket: "earlier" },
];

export const HEALTH_METRICS: HealthMetric[] = [
  { label: "Build Readiness", value: 82, tone: "primary" },
  { label: "Project Health",  value: 91, tone: "success" },
  { label: "Completion",      value: 68, tone: "primary" },
];

export const MISSING = ["Testing", "Deployment"];

export const CONTEXT_MEMORY_ENTRIES: [string, string][] = [
  ["Role", "Founder & full-stack"],
  ["Stack", "TanStack, Tailwind, Supabase"],
  ["Tone", "Direct, concise"],
  ["Focus", "Shipping Arvo v1"],
];

export const GOALS = [
  "Ship Builder Workspace v1",
  "Reduce onboarding to <2 min",
  "Hit 100 active builders",
];
