import {
  Lightbulb, ListChecks, Palette, Code2, Rocket, Activity,
  Github, Cloud, Database, GitBranch, Figma,
  Boxes, Target, AlertTriangle, Wand2, Layers, ClipboardList,
  FlaskConical,
} from "lucide-react";
import type { Stage, ActivityEntry, ToolItem, HealthMetric, MemoryItem, Recommendation, ModelOption } from "../types/builder.types";
import type { AgentStatus } from "../types/agent.types";

export const stages: Stage[] = [
  { id: "idea", name: "Idea", short: "Vision & PRD", icon: Lightbulb, status: "done", progress: 100, owner: "PM Agent", task: "Locked scope", artifacts: 4 },
  { id: "planning", name: "Planning", short: "Stories & schema", icon: ListChecks, status: "done", progress: 100, owner: "PM Agent", task: "Roadmap approved", artifacts: 6 },
  { id: "design", name: "Design", short: "UI specs & prompts", icon: Palette, status: "active", progress: 64, owner: "UI/UX Agent", task: "Drafting v0 component variants", artifacts: 5 },
  { id: "development", name: "Development", short: "Frontend, backend, AI", icon: Code2, status: "queued", progress: 0, owner: "FE Agent", task: "Awaiting design lock", artifacts: 0 },
  { id: "testing", name: "Testing", short: "QA & coverage", icon: FlaskConical, status: "queued", progress: 0, owner: "QA Agent", task: "—", artifacts: 0 },
  { id: "deployment", name: "Deployment", short: "Ship to production", icon: Rocket, status: "queued", progress: 0, owner: "DevOps", task: "—", artifacts: 0 },
  { id: "monitoring", name: "Monitoring", short: "Health & telemetry", icon: Activity, status: "queued", progress: 0, owner: "SRE Agent", task: "—", artifacts: 0 },
];

export const models: ModelOption[] = [
  { name: "Auto", tag: "arvo", hint: "Arvo picks the best model" },
  { name: "Claude", tag: "anthropic", hint: "Long-form reasoning" },
  { name: "GPT-5", tag: "openai", hint: "General purpose" },
  { name: "Gemini", tag: "google", hint: "Multimodal" },
  { name: "Lovable", tag: "lovable", hint: "Full-stack web" },
  { name: "Cursor", tag: "cursor", hint: "Repo-aware coding" },
  { name: "DeepSeek", tag: "deepseek", hint: "Cost-efficient code" },
];

export const activity: ActivityEntry[] = [
  { time: "10:42", agent: "UI Agent", text: "Completed Design Brief", tone: "completed" as AgentStatus },
  { time: "10:31", agent: "Research Agent", text: "Found 18 competitors, extracted 12 insights", tone: "completed" as AgentStatus },
  { time: "10:15", agent: "PM Agent", text: "Updated roadmap — moved auth to v1.1", tone: "completed" as AgentStatus },
  { time: "09:58", agent: "Backend Agent", text: "Generated database schema (7 tables)", tone: "completed" as AgentStatus },
  { time: "09:41", agent: "UX Agent", text: "Started v0 component generation", tone: "working" as AgentStatus },
  { time: "09:22", agent: "PM Agent", text: "Locked MVP scope", tone: "completed" as AgentStatus },
];

export const memory: MemoryItem[] = [
  { label: "Requirements", count: 23, icon: ClipboardList },
  { label: "Architecture Decisions", count: 6, icon: Boxes },
  { label: "User Decisions", count: 14, icon: Target },
  { label: "Prompts", count: 41, icon: Wand2 },
  { label: "Generated Assets", count: 128, icon: Layers },
  { label: "Risks", count: 3, icon: AlertTriangle },
];

export const tools: ToolItem[] = [
  { name: "GitHub", icon: Github, status: "connected", meta: "Repository · demo" },
  { name: "Vercel", icon: Cloud, status: "connected", meta: "Previews · demo" },
  { name: "Supabase", icon: Database, status: "connected", meta: "Database · demo" },
  { name: "Figma", icon: Figma, status: "connected", meta: "Design files · demo" },
  { name: "Linear", icon: GitBranch, status: "disconnected", meta: "Connect" },
  { name: "Cloudflare", icon: Cloud, status: "disconnected", meta: "Connect" },
];

export const health: HealthMetric[] = [
  { label: "Architecture", value: 92 },
  { label: "Frontend", value: 81 },
  { label: "Backend", value: 88 },
  { label: "Testing", value: 43 },
  { label: "Performance", value: 90 },
  { label: "Accessibility", value: 79 },
  { label: "Documentation", value: 65 },
];

export const initialRecos: Recommendation[] = [
  { id: "r1", text: "Approve **Design Brief** to unlock frontend agents.", saved: false },
  { id: "r2", text: "Consider adding **offline mode** — 62% of users have unstable connectivity.", saved: false },
  { id: "r3", text: "Generate **test plan** before Stage 4.", saved: false },
];

export const memoryDetails: Record<string, string[]> = {
  "Requirements": ["User can compute CGPA across 3 grading scales", "Semester history exportable to PDF", "Mobile-first responsive layout", "Offline first — cached local state"],
  "Architecture Decisions": ["React + Vite frontend", "Supabase Postgres backend", "PWA with service worker", "Zustand for state", "Deploy target: Vercel edge"],
  "User Decisions": ["Prefer semester-based aggregation over year", "Allow custom grading scale entry", "Skip auth for v0 — anonymous local mode"],
  "Prompts": ["Design brief prompt · v2.1", "Onboarding copy prompt · v1.0", "Empty state prompt · v0.3"],
  "Generated Assets": ["12 wireframes", "8 component variants", "Empty state illustrations", "Icon set (32 icons)"],
  "Risks": ["Testing coverage under threshold", "Offline sync conflicts unhandled", "PDF export size on large datasets"],
};
