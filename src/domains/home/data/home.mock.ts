import type { CommandCenterItem, FocusItem, InsightItem } from "../types/home.types";

export const initialCommandCenter: CommandCenterItem[] = [
  { id: "cc1", agent: "Frontend Agent", title: "Builder Agent completed Authentication", detail: "OAuth + magic link wired · Student Budget Tracker", time: "12m", kind: "ai", suggested: { label: "Continue Dashboard", path: "/workspace" } },
  { id: "cc2", agent: "Research Agent", title: "Research Agent found 4 competitors", detail: "Notion AI, Raycast AI, Cursor, Linear", time: "1h", kind: "research", suggested: { label: "Review findings", path: "/workspace" } },
  { id: "cc3", agent: "DevOps Agent", title: "Deployment succeeded", detail: "arvo-landing → production · 2m ago", time: "2m", kind: "deploy", suggested: { label: "Open production", path: "/projects" } },
  { id: "cc4", agent: "PM Agent", title: "PRD ready for review", detail: "Student Budget Tracker — PRD v0.1 drafted", time: "3h", kind: "review", suggested: { label: "Review PRD", path: "/workspace" } },
  { id: "cc5", agent: "Backend Agent", title: "Documentation generated", detail: "arvo-core API reference · 42 endpoints", time: "5h", kind: "doc", suggested: { label: "Open docs", path: "/projects" } },
];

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

export const initialFocus: FocusItem[] = [
  { id: "f1", title: "Review PRD", done: true, hint: "Student Budget Tracker", path: "/workspace" },
  { id: "f2", title: "Approve Design Brief", done: false, hint: "Arvo Platform", path: "/builder" },
  { id: "f3", title: "Generate Backend API", done: false, hint: "Builder · Development", path: "/builder" },
  { id: "f4", title: "Deploy Preview Build", done: false, hint: "feature/builder-workspace", path: "/builder" },
  { id: "f5", title: "Review Database Schema", done: false, hint: "arvo-core", path: "/projects" },
];

export const heroExamples = [
  "Build a SaaS product",
  "Research AI agents",
  "Generate a PRD",
  "Create a marketing plan",
];
