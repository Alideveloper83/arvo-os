// Mock data store for Arvo (client-side, localStorage-backed where useful)

export type ProjectHealth = "healthy" | "attention" | "risk";
export type ProjectStage = "Discovery" | "Planning" | "Building" | "Reviewing" | "Deploying" | "Shipped" | "Paused";

export type Project = {
  id: string;
  name: string;
  description: string;
  progress: number;
  status: "active" | "planning" | "shipped" | "paused";
  health: ProjectHealth;
  updatedAt: string;
  lastOpened: string;
  lastAiActivity: string;
  aiActive: boolean;
  tasks: { total: number; done: number };
  icon: string;
  pinned?: boolean;
  archived?: boolean;
  velocity?: number;
  category?: string;
  stage: ProjectStage;
  currentTask: string;
  resumeAction: string;
  eta?: string;
};

export type ConvBucket = "today" | "yesterday" | "week" | "older";
export type Conversation = {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  bucket?: ConvBucket;
  model?: string;
  project?: string;
  preview?: string;
  messages: Message[];
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  artifact?: Artifact;
  attachments?: { name: string; size: string; type: string }[];
};

export type Artifact = {
  id: string;
  type: "document" | "code" | "table" | "checklist";
  title: string;
  body: string;
};

export type NotificationKind = "system" | "project" | "task" | "deploy" | "ai";
export type NotificationSeverity = "critical" | "important" | "info" | "success";
export type NotificationBucket = "today" | "yesterday" | "earlier";
export type Notification = {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  kind: NotificationKind;
  severity: NotificationSeverity;
  bucket?: NotificationBucket;
  actor?: { initials: string; name: string };
};

export type ActivityKind = "deploy" | "task" | "doc" | "ai" | "project";
export type ActivityBucket = "today" | "yesterday" | "week" | "older";
export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  text: string;
  target: string;
  time: string;
  /** Human-readable timestamp, e.g. "Today • 10:42 AM" */
  stamp?: string;
  bucket?: ActivityBucket;
  detail?: string;
  agent?: string;
  path?: string;
};

export type MemoryItem = { id: string; label: string; value: string };
export type Skill = { id: string; name: string; description: string; enabled: boolean };

export type TaskItem = {
  id: string;
  title: string;
  due: string;
  done: boolean;
  projectId: string;
  priority: "low" | "med" | "high";
};

export const initialProjects: Project[] = [
  { id: "p1", name: "Arvo Platform", description: "Core OS — agents, workspace, builder", progress: 68, status: "active", health: "attention", updatedAt: "2h ago", lastOpened: "2h ago", lastAiActivity: "PRD waiting review", aiActive: true, tasks: { total: 24, done: 17 }, icon: "🧠", pinned: true, velocity: 8, category: "Product", stage: "Building", currentTask: "Builder Workspace scaffolding", resumeAction: "Review generated UI", eta: "2h 14m" },
  { id: "p2", name: "Student Budget Tracker", description: "Personal finance app for students", progress: 42, status: "active", health: "healthy", updatedAt: "Yesterday", lastOpened: "Yesterday", lastAiActivity: "Authentication completed", aiActive: false, tasks: { total: 18, done: 8 }, icon: "💸", pinned: true, velocity: 5, category: "Product", stage: "Building", currentTask: "Wire Plaid sandbox", resumeAction: "Continue Dashboard", eta: "6h 40m" },
  { id: "p3", name: "ExamReady", description: "AI exam prep platform", progress: 88, status: "planning", health: "healthy", updatedAt: "3d ago", lastOpened: "3d ago", lastAiActivity: "Research completed", aiActive: false, tasks: { total: 12, done: 11 }, icon: "📚", velocity: 3, category: "Product", stage: "Reviewing", currentTask: "Final launch polish", resumeAction: "Deploy Project", eta: "45m" },
  { id: "p4", name: "GradeMate", description: "Grading assistant for teachers", progress: 24, status: "paused", health: "risk", updatedAt: "1w ago", lastOpened: "1w ago", lastAiActivity: "Paused — awaiting spec", aiActive: false, tasks: { total: 16, done: 3 }, icon: "✏️", archived: true, velocity: 0, category: "Product", stage: "Paused", currentTask: "Awaiting spec", resumeAction: "Resume project", eta: "—" },
];

export const initialTasks: TaskItem[] = [
  { id: "t1", title: "Finish Builder Workspace design", due: "Today", done: false, projectId: "p1", priority: "high" },
  { id: "t2", title: "Review Q1 roadmap with Maya", due: "Today", done: false, projectId: "p1", priority: "med" },
  { id: "t3", title: "Wire Plaid sandbox", due: "Tomorrow", done: false, projectId: "p2", priority: "high" },
  { id: "t4", title: "Draft launch tweet thread", due: "Fri", done: true, projectId: "p3", priority: "low" },
];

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

export const initialNotifications: Notification[] = [
  { id: "n1", title: "Deployment succeeded", description: "arvo-landing shipped to production", time: "2m", read: false, kind: "deploy", severity: "success", bucket: "today" },
  { id: "n2", title: "Task overdue", description: "Finish Builder Workspace design", time: "1h", read: false, kind: "task", severity: "critical", bucket: "today" },
  { id: "n3", title: "PRD ready for review", description: "Arvo drafted Student Budget Tracker PRD v0.1", time: "3h", read: false, kind: "ai", severity: "important", bucket: "today" },
  { id: "n4", title: "Research completed", description: "Notion AI teardown — 12 findings ready", time: "5h", read: true, kind: "ai", severity: "info", bucket: "today" },
  { id: "n5", title: "Preview built", description: "feature/builder-workspace on preview URL", time: "Yesterday", read: true, kind: "deploy", severity: "success", bucket: "yesterday" },
  { id: "n6", title: "Documentation generated", description: "API reference regenerated for arvo-core", time: "Yesterday", read: true, kind: "ai", severity: "info", bucket: "yesterday" },
  { id: "n7", title: "Welcome to Arvo", description: "Your workspace is live", time: "2d", read: true, kind: "system", severity: "info", bucket: "earlier" },
];

export type CommandCenterItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  kind: "ai" | "deploy" | "doc" | "research" | "review";
  agent: string;
  suggested?: { label: string; path?: string };
};

export const initialCommandCenter: CommandCenterItem[] = [
  { id: "cc1", agent: "Frontend Agent", title: "Builder Agent completed Authentication", detail: "OAuth + magic link wired · Student Budget Tracker", time: "12m", kind: "ai", suggested: { label: "Continue Dashboard", path: "/workspace" } },
  { id: "cc2", agent: "Research Agent", title: "Research Agent found 4 competitors", detail: "Notion AI, Raycast AI, Cursor, Linear", time: "1h", kind: "research", suggested: { label: "Review findings", path: "/workspace" } },
  { id: "cc3", agent: "DevOps Agent", title: "Deployment succeeded", detail: "arvo-landing → production · 2m ago", time: "2m", kind: "deploy", suggested: { label: "Open production", path: "/projects" } },
  { id: "cc4", agent: "PM Agent", title: "PRD ready for review", detail: "Student Budget Tracker — PRD v0.1 drafted", time: "3h", kind: "review", suggested: { label: "Review PRD", path: "/workspace" } },
  { id: "cc5", agent: "Backend Agent", title: "Documentation generated", detail: "arvo-core API reference · 42 endpoints", time: "5h", kind: "doc", suggested: { label: "Open docs", path: "/projects" } },
];

export const initialActivity: ActivityItem[] = [
  { id: "a1", kind: "deploy", text: "deployed", target: "arvo-landing", time: "2m", stamp: "2 minutes ago", bucket: "today", agent: "DevOps Agent", detail: "Production deploy completed in 48s. 0 failed checks, 12 edge regions updated.", path: "/builder" },
  { id: "a2", kind: "task", text: "completed task", target: "Design review", time: "1h", stamp: "Today • 09:14 AM", bucket: "today", agent: "UI/UX Agent", detail: "Design review closed with 3 accepted suggestions and 1 deferred item.", path: "/builder" },
  { id: "a3", kind: "doc", text: "uploaded", target: "research-notes.pdf", time: "2h", stamp: "Today • 08:20 AM", bucket: "today", agent: "Research Agent", detail: "18 pages parsed and indexed into project memory.", path: "/workspace" },
  { id: "a4", kind: "ai", text: "agent finished", target: "Weekly digest", time: "3h", stamp: "Today • 07:02 AM", bucket: "today", agent: "PM Agent", detail: "Weekly digest generated across 3 active projects.", path: "/workspace" },
  { id: "a5", kind: "project", text: "created", target: "Onboarding flow", time: "5h", stamp: "Today • 05:40 AM", bucket: "today", agent: "PM Agent", detail: "New flow scaffolded with 6 screens and 2 empty states.", path: "/projects" },
  { id: "a6", kind: "deploy", text: "preview built for", target: "feature/builder", time: "Yesterday", stamp: "Yesterday • 06:12 PM", bucket: "yesterday", agent: "DevOps Agent", detail: "Preview URL live for feature/builder-workspace.", path: "/builder" },
  { id: "a7", kind: "ai", text: "drafted PRD for", target: "Budget Tracker", time: "Yesterday", stamp: "Yesterday • 11:35 AM", bucket: "yesterday", agent: "PM Agent", detail: "PRD v0.1 drafted — problem, users, goals, milestones.", path: "/workspace" },
  { id: "a8", kind: "task", text: "closed 4 tasks in", target: "ExamReady", time: "3d ago", stamp: "Tuesday", bucket: "week", agent: "QA Agent", detail: "Regression suite passed; 4 tasks auto-closed.", path: "/projects" },
  { id: "a9", kind: "doc", text: "generated schema for", target: "arvo-core", time: "1w ago", stamp: "Last week", bucket: "older", agent: "Backend Agent", detail: "14 tables, RLS policies included.", path: "/builder" },
];

export type InsightItem = { id: string; text: string; tone: "info" | "warn" | "success"; path: string };

/** Rotating contextual insights shown under the greeting. */
export const workspaceInsights: InsightItem[] = [
  { id: "i1", text: "2 projects need your review", tone: "warn", path: "/projects" },
  { id: "i2", text: "1 build is waiting for approval", tone: "warn", path: "/builder" },
  { id: "i3", text: "You have 3 unfinished tasks", tone: "info", path: "/projects" },
  { id: "i4", text: "Your deployment completed successfully", tone: "success", path: "/builder" },
  { id: "i5", text: "All agents are idle and ready", tone: "info", path: "/workspace" },
];

/** Actionable status chips (replaces passive stats). */
export const actionableStatus: InsightItem[] = [
  { id: "s1", text: "Design approval required", tone: "warn", path: "/builder" },
  { id: "s2", text: "Backend generation ready", tone: "info", path: "/builder" },
  { id: "s3", text: "Review PRD before continuing", tone: "warn", path: "/workspace" },
];

export type FocusItem = { id: string; title: string; done: boolean; hint: string; path: string };

export const initialFocus: FocusItem[] = [
  { id: "f1", title: "Review PRD", done: true, hint: "Student Budget Tracker", path: "/workspace" },
  { id: "f2", title: "Approve Design Brief", done: false, hint: "Arvo Platform", path: "/builder" },
  { id: "f3", title: "Generate Backend API", done: false, hint: "Builder · Development", path: "/builder" },
  { id: "f4", title: "Deploy Preview Build", done: false, hint: "feature/builder-workspace", path: "/builder" },
  { id: "f5", title: "Review Database Schema", done: false, hint: "arvo-core", path: "/projects" },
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

export const heroExamples = [
  "Build a SaaS product",
  "Research AI agents",
  "Generate a PRD",
  "Create a marketing plan",
];

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// Mock AI response generator
export function mockAIReply(prompt: string): string {
  const p = prompt.toLowerCase();
  if (p.includes("prd")) return "Drafting a PRD now. I'll cover problem, users, goals, non-goals, and milestones — let me know if you want a specific template.";
  if (p.includes("roadmap")) return "Here's a 6-week roadmap split into discovery, build, and launch phases. I can expand any phase into tasks.";
  if (p.includes("research")) return "I'll pull the top 5 sources and synthesize. Want citations inline or as footnotes?";
  if (p.includes("design") || p.includes("ui")) return "I can spec the screens, components, and interaction states. Should I start with a flow diagram?";
  return "Got it. Here's how I'd approach this:\n\n1. Clarify the goal and constraints\n2. Break it into 3–5 milestones\n3. Identify the first concrete action\n\nWant me to expand any of these?";
}
