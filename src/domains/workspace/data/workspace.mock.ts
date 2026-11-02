import type { Conversation } from "../types/workspace.types";
import type { LucideIcon } from "lucide-react";
import {
  Wand2, Search as SearchIcon, ClipboardList, Palette, Bug, Eye, Rocket, Sparkles,
  Layout, Database, Code as CodeIcon, Compass, BookOpen, FileText, Target, ListChecks,
  Image as ImageIcon, RefreshCw, HeartPulse, Server, Braces, CheckCircle2,
} from "lucide-react";
import type { AiMode, AiModeConfig, SlashCommand } from "../types/workspace.types";

export const initialConversations: Conversation[] = [
  {
    id: "c1",
    title: "Scope the Arvo Platform MVP with agents and Forge",
    pinned: true, updatedAt: "2m ago", bucket: "today", model: "Claude Sonnet 4", project: "Arvo Platform",
    preview: "Here's a minimal scope for a v1 you could ship in 2 weeks…",
    messages: [
      { id: "m1", role: "user", content: "Help me scope the Arvo Platform MVP.", createdAt: "10:02" },
      { id: "m2", role: "assistant", content: "Here's a minimal scope for a v1 you could ship in 2 weeks:\n\n- **Projects**: one workspace per project, scoped tasks inside it\n- **Agents**: universal pool plus per-project agents, each observable\n- **Knowledge**: notes, decisions and research attached to the project\n- **Forge**: generated UI that stays editable afterwards\n\nWant me to draft a PRD?", createdAt: "10:02",
        artifact: { id: "a1", type: "document", title: "Arvo Platform — PRD v0.1", body: "# Arvo Platform — PRD\n\n## Problem\nTeams run agents, tasks and documents in separate tools, so nothing about a project lives in one place.\n\n## Users\n- Product teams shipping with AI agents\n- Solo builders running their own roadmap\n\n## Goals\n1. Open a project and see its live mission\n2. Keep every entity scoped to the project that owns it\n3. Generate UI in Forge that remains editable\n\n## Non-goals\n- Multiplayer editing\n- A hosted backend before local persistence is proven\n\n## Milestones\n- Week 1: Project registry + Tasks board\n- Week 2: Knowledge and Memory centres\n- Week 3: Agents, Forge handoff and Activity" } },
    ],
  },
  { id: "c2", title: "Research: AutoGPT vs CrewAI vs LangGraph", pinned: true, updatedAt: "1h ago", bucket: "today", model: "GPT-4o", project: "Arvo Platform", preview: "Compare AutoGPT, CrewAI, and LangGraph.",
    messages: [{ id: "m3", role: "user", content: "Compare AutoGPT, CrewAI, and LangGraph.", createdAt: "09:14" }] },
  { id: "c3", title: "Marketing launch plan — waitlist to 10k users", pinned: false, updatedAt: "3h ago", bucket: "today", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Draft a launch plan for Arvo.",
    messages: [{ id: "m4", role: "user", content: "Draft a launch plan for Arvo.", createdAt: "07:20" }] },
  { id: "c4", title: "SaaS pricing model exploration", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Gemini 1.5 Pro", project: "Arvo Platform", preview: "Compare freemium vs trial vs usage.", messages: [] },
  { id: "c5", title: "Onboarding copy revision pass", pinned: false, updatedAt: "Yesterday", bucket: "yesterday", model: "Claude Sonnet 4", project: "Arvo Platform", preview: "Tighten the 5-step wizard microcopy.", messages: [] },
  { id: "c7", title: "Competitive teardown — Notion AI", pinned: false, updatedAt: "5d ago", bucket: "week", model: "GPT-4o", project: "Arvo Platform", preview: "Screens, pricing, positioning.", messages: [] },
  { id: "c8", title: "Old brainstorm — naming exercises", pinned: false, updatedAt: "3w ago", bucket: "older", model: "GPT-4o", project: "Arvo Platform", preview: "Domain and vibe checks.", messages: [] },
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

export const EMPTY_CHAT_PROMPTS: Record<AiMode, { icon: LucideIcon; text: string }[]> = {
  build:      [{ icon: Wand2, text: "Build an agent task board" }, { icon: Layout, text: "Scaffold a SaaS dashboard" }, { icon: Database, text: "Wire auth and database" }, { icon: CodeIcon, text: "Generate reusable components" }],
  research:   [{ icon: SearchIcon, text: "Compare top 5 AI agent frameworks" }, { icon: Compass, text: "Analyze pricing for AI IDEs" }, { icon: BookOpen, text: "Summarize a doc I upload" }, { icon: FileText, text: "Find sources on RLS best practices" }],
  plan:       [{ icon: ClipboardList, text: "Draft a 6-week roadmap" }, { icon: Target, text: "Break MVP into milestones" }, { icon: ListChecks, text: "Turn ideas into tasks" }, { icon: Wand2, text: "Prioritize this backlog" }],
  design:     [{ icon: Palette, text: "Design a hero section" }, { icon: Layout, text: "Sketch dashboard layout" }, { icon: ImageIcon, text: "Propose a design system" }, { icon: Sparkles, text: "Refine visual hierarchy" }],
  debug:      [{ icon: Bug, text: "Diagnose this stack trace" }, { icon: CodeIcon, text: "Fix a hydration mismatch" }, { icon: SearchIcon, text: "Find the root cause" }, { icon: RefreshCw, text: "Suggest a repro test" }],
  review:     [{ icon: Eye, text: "Audit a PR summary" }, { icon: ListChecks, text: "Review this PRD" }, { icon: FileText, text: "Critique copy for tone" }, { icon: HeartPulse, text: "Check accessibility" }],
  deploy:     [{ icon: Rocket, text: "Prepare production checklist" }, { icon: Server, text: "Configure edge runtime" }, { icon: Braces, text: "Set env vars for staging" }, { icon: CheckCircle2, text: "Pre-flight release checks" }],
  brainstorm: [{ icon: Sparkles, text: "Product names for an AI OS" }, { icon: Wand2, text: "New feature directions" }, { icon: Compass, text: "Explore adjacent markets" }, { icon: Palette, text: "Wild UI experiments" }],
};
