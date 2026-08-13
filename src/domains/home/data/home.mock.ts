import type { ActivityItem, CommandCenterItem, FocusItem, InsightItem } from "../types/home.types";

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
