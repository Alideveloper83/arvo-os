import { useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { findProject } from "@/app/read-models";
import { timeAgo } from "@/shared/utils/time";
import { isKindVisible, useNotificationPrefs } from "@/shared/state/notification-prefs";
import {
  clearAll as storeClearAll,
  getNotifications,
  getServerNotifications,
  markAllRead as storeMarkAllRead,
  markRead as storeMarkRead,
  remove as storeRemove,
  subscribeNotifications,
} from "../state/notification-store";
import type { Notification } from "../types/notification.types";

export type NotificationFilter = "all" | "unread" | Notification["kind"];

/** Matches the storage-failure copy used across the persisted domains. */
const FAIL = "Couldn't save — browser storage is full or blocked.";

/**
 * The one reactive view of the authoritative notification store. Every
 * surface (bell badge, drawer, /notifications) consumes this; mutators only
 * toast success after the write-first commit actually persisted.
 *
 * `items` is filtered by the Settings-owned notification preferences —
 * preferences decide which kinds are shown, they never touch the feed store.
 * Surfaces that mount per interaction (drawer) and the live store subscription
 * keep the badge honest without a reload.
 */
export function useNotificationsData() {
  const all = useSyncExternalStore(subscribeNotifications, getNotifications, getServerNotifications);
  const prefs = useNotificationPrefs();
  const navigate = useNavigate();
  const items = all.filter((n) => isKindVisible(prefs, n.kind)).map((n): Notification => {
    if (!n.taskCompletion) return n;
    const completed = new Date(n.taskCompletion.completedAt).toDateString();
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return {
      ...n,
      time: timeAgo(n.taskCompletion.completedAt),
      bucket: completed === today.toDateString() ? "today" : completed === yesterday.toDateString() ? "yesterday" : "earlier",
    };
  });
  const unread = items.filter((i) => !i.read).length;

  const markRead = (id: string) => {
    if (!storeMarkRead(id)) toast.error(FAIL);
  };
  const remove = (id: string) => {
    if (!storeRemove(id)) toast.error(FAIL);
  };
  const markAllRead = () => {
    if (storeMarkAllRead()) toast.success("All caught up");
    else toast.error(FAIL);
  };
  const clearAll = () => {
    if (storeClearAll()) toast("Cleared all");
    else toast.error(FAIL);
  };

  const openNotification = (n: Notification) => {
    markRead(n.id);
    const projectId = n.taskCompletion?.projectId;
    if (projectId && findProject(projectId)) {
      navigate({ to: "/projects/$id/$section", params: { id: projectId, section: "tasks" } });
      return;
    }
    const path = n.taskCompletion || n.kind === "task" ? "/tasks"
      : n.kind === "deploy" || n.kind === "project" ? "/projects"
      : n.kind === "ai" ? "/workspace" : "/settings";
    navigate({ to: path });
  };

  return { items, unread, markRead, remove, markAllRead, clearAll, openNotification };
}

export function useNotifications() {
  const { items, unread, markAllRead, clearAll, markRead, openNotification } = useNotificationsData();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const shown = useMemo(() => {
    return items.filter((n) => {
      const matchesQ = !q || (n.title + " " + n.description).toLowerCase().includes(q.toLowerCase());
      const matchesF = filter === "all" ? true : filter === "unread" ? !n.read : n.kind === filter;
      return matchesQ && matchesF;
    });
  }, [items, q, filter]);

  return { items, q, setQ, filter, setFilter, shown, unread, markAllRead, clearAll, markRead, openNotification };
}
