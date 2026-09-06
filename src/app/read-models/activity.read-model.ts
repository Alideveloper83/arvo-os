import { useMemo } from "react";

/**
 * Application-level activity read model.
 *
 * The activity stream is a cross-project feed of everything agents and people
 * did in the workspace — deploys, task closures, uploads, agent runs, project
 * creation. It belongs to no single domain: the Home timeline groups it by day
 * and the Projects activity tab lists it flat. It therefore lives at the
 * application layer, and both domains read it from here.
 *
 * Previously the dataset sat in `domains/home/data`, which forced the projects
 * domain to import from home. Owning it here keeps the dependency direction
 * `domain → app read model` for both consumers.
 *
 * The data below is static mock content; there is no activity service yet.
 */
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

const activityFeed: ActivityItem[] = [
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

/** The full workspace activity stream, newest first. */
export function getActivityFeed(): ActivityItem[] {
  return activityFeed;
}

/** Activity grouped into day buckets, in display order. Empty buckets are dropped. */
export function getActivityByBucket(): { bucket: ActivityBucket; items: ActivityItem[] }[] {
  const order: ActivityBucket[] = ["today", "yesterday", "week", "older"];
  return order
    .map((bucket) => ({
      bucket,
      items: activityFeed.filter((a) => (a.bucket ?? "today") === bucket),
    }))
    .filter((group) => group.items.length > 0);
}

export function useActivityFeed(): ActivityItem[] {
  return useMemo(() => getActivityFeed(), []);
}
