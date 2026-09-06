import { useMemo, useState } from "react";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { initialNotifications } from "../data/notifications.mock";
import type { Notification } from "../types/notification.types";

export type NotificationFilter = "all" | "unread" | Notification["kind"];

export function useNotifications() {
  const [items, setItems] = usePersistedState<Notification[]>(storageKeys.notifications, initialNotifications);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const shown = useMemo(() => {
    return items.filter((n) => {
      const matchesQ = !q || (n.title + " " + n.description).toLowerCase().includes(q.toLowerCase());
      const matchesF = filter === "all" ? true : filter === "unread" ? !n.read : n.kind === filter;
      return matchesQ && matchesF;
    });
  }, [items, q, filter]);

  const unread = items.filter((i) => !i.read).length;

  const markAllRead = () => { setItems(items.map((i) => ({ ...i, read: true }))); toast.success("All caught up"); };
  const clearAll = () => { setItems([]); toast("Cleared all"); };
  const markRead = (id: string) => setItems(items.map((i) => (i.id === id ? { ...i, read: true } : i)));

  return { items, q, setQ, filter, setFilter, shown, unread, markAllRead, clearAll, markRead };
}
