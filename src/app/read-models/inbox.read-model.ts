import { useMemo } from "react";
import { storageKeys } from "@/infrastructure/persistence";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { useProjects } from "@/domains/projects/hooks/useProjects";
import { findProject } from "./projects.read-model";
import {
  useAgentsStore,
  useMemoryStore,
  useTasksStore,
} from "./store-access";

/**
 * Inbox read model — the application-level composition for the universal
 * Inbox surface. It never stores events: the feed itself comes from
 * `activity.read-model` (derived from the Task/Knowledge/Memory/Agent stores).
 * This module adds only what the Inbox needs on top of that:
 *
 * 1. the global attention ledger (things that require the user to act), and
 * 2. a minimal persisted read-state layer (event ids, not event copies).
 */

export type InboxTarget =
  | { kind: "project-section"; projectId: string; section: string }
  | { kind: "route"; path: "/tasks" | "/memory" | "/agents" | "/knowledge" | "/projects" };

export interface AttentionItem {
  id: string;
  tone: "destructive" | "warning" | "muted";
  /** What the user must do, phrased from their side. */
  title: string;
  /** Where it comes from — project or workspace scope. */
  meta: string;
  target: InboxTarget;
}

export function useInboxAttention(): AttentionItem[] {
  const [tasks] = useTasksStore();
  const [memory] = useMemoryStore();
  const [agents] = useAgentsStore();
  const projects = useProjects();

  return useMemo(() => {
    const items: AttentionItem[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const projectName = (id: string) => findProject(id)?.name ?? "Workspace";

    const overdue = tasks
      .filter((t) => t.status !== "DONE" && t.dueDate && t.dueDate < today)
      .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
      .slice(0, 6);
    for (const t of overdue) {
      items.push({
        id: `att-overdue-${t.id}`,
        tone: "destructive",
        title: `"${t.title}" is overdue`,
        meta: projectName(t.projectId),
        target: { kind: "project-section", projectId: t.projectId, section: "tasks" },
      });
    }

    const reviewByProject = new Map<string, number>();
    for (const t of tasks) {
      if (t.status === "REVIEW") reviewByProject.set(t.projectId, (reviewByProject.get(t.projectId) ?? 0) + 1);
    }
    for (const [projectId, n] of [...reviewByProject.entries()].slice(0, 4)) {
      items.push({
        id: `att-review-${projectId}`,
        tone: "warning",
        title: `${n} task${n > 1 ? "s" : ""} awaiting review`,
        meta: projectName(projectId),
        target: { kind: "project-section", projectId, section: "tasks" },
      });
    }

    const memoriesToConfirm = memory.filter((m) => m.status === "NEEDS_REVIEW" && m.projectId).length;
    if (memoriesToConfirm > 0) {
      items.push({
        id: "att-memory",
        tone: "warning",
        title: `${memoriesToConfirm} ${memoriesToConfirm > 1 ? "memories need confirmations" : "memory needs confirmation"}`,
        meta: "Across projects",
        target: { kind: "route", path: "/memory" },
      });
    }

    const paused = agents.filter((a) => a.status === "paused").length;
    if (paused > 0) {
      items.push({
        id: "att-agents",
        tone: "muted",
        title: `${paused} agent${paused > 1 ? "s are" : " is"} paused`,
        meta: "Agent Center",
        target: { kind: "route", path: "/agents" },
      });
    }

    return items;
    // `projects` is a read-only dep: rename/delete must refresh attention row labels.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, memory, agents, projects]);
}

/** Persisted shape: ids of explicitly read events, ids forced back to unread, and a mark-all cutoff. */
interface InboxReadStateData {
  read: string[];
  unread: string[];
  readAllAt: string | null;
}

const EMPTY_READ_STATE: InboxReadStateData = { read: [], unread: [], readAllAt: null };
const READ_HISTORY_CAP = 400;

/**
 * Read/unread lives beside the domain stores, never inside them: it is Inbox
 * presentation state keyed by the derived feed's stable event ids.
 */
export function useInboxReadState() {
  const [data, setData] = usePersistedState<InboxReadStateData>(storageKeys.inbox.read, EMPTY_READ_STATE);

  return useMemo(() => {
    const isRead = (id: string, at: string) => {
      if (data.unread.includes(id)) return false;
      if (data.read.includes(id)) return true;
      return !!data.readAllAt && Date.parse(at) <= Date.parse(data.readAllAt);
    };
    const markRead = (id: string) =>
      setData((prev) => ({
        ...prev,
        unread: prev.unread.filter((x) => x !== id),
        read: [...prev.read.slice(-READ_HISTORY_CAP), id],
      }));
    const markUnread = (id: string) =>
      setData((prev) => ({
        ...prev,
        read: prev.read.filter((x) => x !== id),
        unread: [...new Set([...prev.unread, id])].slice(-READ_HISTORY_CAP),
      }));
    const markAllRead = () =>
      setData((prev) => ({ read: [], unread: [], readAllAt: new Date().toISOString() }));
    return { isRead, markRead, markUnread, markAllRead };
  }, [data, setData]);
}

/** Active (non-archived) projects for the Inbox project filter — never hard-coded. */
export function useInboxProjects() {
  const projects = useProjects();
  return useMemo(() => projects.filter((p) => !p.archived), [projects]);
}
