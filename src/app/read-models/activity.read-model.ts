import { useMemo } from "react";
import { timeAgo } from "@/shared/utils/time";
import {
  useAgentsStore,
  useKnowledgeStore,
  useMemoryStore,
  useTasksStore,
} from "./store-access";
import { findProject } from "./projects.read-model";

/**
 * Application-level activity read model.
 *
 * The feed is *derived*, not stored: every event comes from real domain
 * state — task completions, knowledge and memory edits (their lifecycle
 * statuses included) and agent configuration activity. Nothing here is a
 * fabricated array; when a surface shows an event, a record produced it.
 *
 * `origin` keeps the Agent-vs-System distinction (§ Activity design):
 * "agent" events are things an agent did (its own configuration history),
 * "system" events are things that happened in ArVO.
 *
 * Consumers: Home timeline, Project Activity, Project Overview, Forge.
 */
export type ActivityDomain = "task" | "knowledge" | "memory" | "agent" | "project";
export type ActivityBucket = "today" | "yesterday" | "week" | "older";

export interface ActivityItem {
  id: string;
  domain: ActivityDomain;
  origin: "agent" | "system";
  /** Verb phrase, e.g. "completed", "added", "archived", or the agent's own entry text. */
  text: string;
  /** Entity title (task / item / agent name). */
  target: string;
  projectId?: string;
  projectName?: string;
  /** Agent name when `origin` is "agent". */
  agent?: string;
  /** Agent role + glyph key, so feeds render the same identity tile as the directory. */
  agentRole?: string;
  agentIcon?: string;
  /** ISO timestamp of the underlying change. */
  at: string;
}

const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

function bucketOf(at: string, now: number): ActivityBucket {
  const then = Date.parse(at);
  if (Number.isNaN(then)) return "older";
  const diffDays = Math.round((startOfDay(now) - startOfDay(then)) / DAY);
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "yesterday";
  if (diffDays < 7) return "week";
  return "older";
}

export function useSystemActivity(projectId?: string): ActivityItem[] {
  const [tasks] = useTasksStore();
  const [knowledge] = useKnowledgeStore();
  const [memory] = useMemoryStore();
  const [agents] = useAgentsStore();

  return useMemo(() => {
    const events: ActivityItem[] = [];
    const projectName = (id?: string) => (id ? findProject(id)?.name : undefined);

    for (const t of tasks) {
      if (!t.completedAt) continue;
      events.push({
        id: `task-${t.id}-done`,
        domain: "task",
        origin: "system",
        text: "completed",
        target: t.title,
        projectId: t.projectId,
        projectName: projectName(t.projectId),
        at: t.completedAt,
      });
    }
    for (const k of knowledge) {
      events.push({
        id: `knowledge-${k.id}`,
        domain: "knowledge",
        origin: "system",
        text: k.updatedAt === k.createdAt ? "added" : "updated",
        target: k.title,
        projectId: k.projectId,
        projectName: projectName(k.projectId),
        at: k.updatedAt,
      });
    }
    for (const m of memory) {
      const text =
        m.status === "ARCHIVED" ? "archived" : m.updatedAt === m.createdAt ? "added" : "updated";
      events.push({
        id: `memory-${m.id}`,
        domain: "memory",
        origin: "system",
        text,
        target: m.title,
        projectId: m.projectId,
        projectName: projectName(m.projectId),
        at: m.updatedAt,
      });
    }
    for (const a of agents) {
      for (const e of a.activity) {
        events.push({
          id: `agent-${a.id}-${e.id}`,
          domain: "agent",
          origin: "agent",
          text: e.text,
          target: a.name,
          projectId: a.projectId,
          projectName: a.projectId ? projectName(a.projectId) : undefined,
          agent: a.name,
          agentRole: a.role,
          agentIcon: a.icon,
          at: e.at,
        });
      }
    }

    events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    // A universal agent belongs to no project, so its own events legitimately
    // appear in every project. Records (tasks, knowledge, memory) are scoped:
    // an unprojected or dead-project record must not surface as if it were this
    // project's activity, and callers that want the whole feed pass no project.
    const scoped = projectId
      ? events.filter((e) => (e.domain === "agent" && !e.projectId) || e.projectId === projectId)
      : events;
    return scoped.slice(0, 80);
  }, [tasks, knowledge, memory, agents, projectId]);
}

/** Group a derived feed into day buckets, newest bucket first. Empty buckets drop out. */
export function bucketActivity(
  items: ActivityItem[],
  now: number = Date.now(),
): { bucket: ActivityBucket; items: ActivityItem[] }[] {
  const order: ActivityBucket[] = ["today", "yesterday", "week", "older"];
  const tagged = items.map((i) => ({ item: i, bucket: bucketOf(i.at, now) }));
  return order
    .map((bucket) => ({ bucket, items: tagged.filter((t) => t.bucket === bucket).map((t) => t.item) }))
    .filter((group) => group.items.length > 0);
}

/** Newest event's relative age, or "—" when the scope has no activity. */
export function lastActivityAgo(items: ActivityItem[]): string {
  return items.length ? timeAgo(items[0].at) : "—";
}
