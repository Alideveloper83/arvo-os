import { createRevisionedDoc, isBrowser, storageKeys } from "@/infrastructure/persistence";
import { notifyStorageConflict } from "@/shared/state/storage-conflict";
import type { Notification } from "../types/notification.types";

/**
 * The single authoritative notification registry for the whole application.
 *
 * `arvo:notifications` holds the complete current list. On first run the
 * seed list is adopted once and committed immediately, so after that the
 * persisted registry is the truth: a dismissed, removed or read notification
 * never resurrects from `notifications.mock.ts` on a later load, and an
 * explicitly emptied inbox (`[]`) stays empty.
 *
 * Every surface — the TopBar bell, the notifications drawer, the
 * `/notifications` screen — reads this one store through
 * `useNotificationsData()`; there is no second copy of the feed anywhere.
 *
 * Write-first commit: memory (and therefore every subscriber's UI) only moves
 * when the localStorage write actually persisted, so a quota/blocked-storage
 * failure can never produce a false "success" state on screen.
 *
 * Cross-tab integrity: the feed is one document, so commits go through a
 * revisioned compare-and-swap — a stale tab adopts the newer feed and re-applies
 * its own change over it instead of overwriting another tab's dismissals, and
 * `storage` events keep open tabs in step.
 *
 * Inbox read-state remains independent; local completion notifications carry
 * task identity, while illustrative samples have no corresponding real event.
 */

const NOTIFICATIONS_KEY = storageKeys.notifications;

type Listener = () => void;

const listeners = new Set<Listener>();

/** Server/hydration fallback — must stay referentially stable. */
const serverSnapshot: Notification[] = [];

let notifications: Notification[] = serverSnapshot;
let loaded = false;

const KINDS = new Set<Notification["kind"]>(["system", "project", "task", "deploy", "ai"]);
const SEVERITIES = new Set<Notification["severity"]>(["critical", "important", "info", "success"]);
const BUCKETS = new Set<Notification["bucket"]>(["today", "yesterday", "earlier"]);

/** Defence in depth: coerce each stored record into a usable Notification. */
function normalize(raw: Notification): Notification {
  return {
    ...raw,
    description: typeof raw.description === "string" ? raw.description : "",
    time: typeof raw.time === "string" ? raw.time : "",
    read: raw.read === true,
    kind: KINDS.has(raw.kind) ? raw.kind : "system",
    severity: SEVERITIES.has(raw.severity) ? raw.severity : "info",
    bucket: raw.bucket && BUCKETS.has(raw.bucket) ? raw.bucket : undefined,
    taskCompletion: raw.taskCompletion && typeof raw.taskCompletion.taskId === "string" &&
      typeof raw.taskCompletion.completedAt === "string" && Number.isFinite(Date.parse(raw.taskCompletion.completedAt))
      ? {
          taskId: raw.taskCompletion.taskId,
          projectId: typeof raw.taskCompletion.projectId === "string" ? raw.taskCompletion.projectId : undefined,
          completedAt: raw.taskCompletion.completedAt,
        }
      : undefined,
    actor:
      raw.actor && typeof raw.actor === "object" && typeof raw.actor.initials === "string"
        ? { initials: raw.actor.initials, name: typeof raw.actor.name === "string" ? raw.actor.name : "" }
        : undefined,
  };
}

/** Returns null only when the stored value is unusable (missing/corrupt/not an array). */
function parseStored(raw: unknown): Notification[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter(
      (item): item is Notification =>
        !!item && typeof item === "object" &&
        typeof (item as Notification).id === "string" &&
        typeof (item as Notification).title === "string",
    )
    .map(normalize);
}

const doc = createRevisionedDoc<Notification[]>(NOTIFICATIONS_KEY, parseStored);

function ensureLoaded(): void {
  if (loaded || !isBrowser()) return;
  const stored = doc.load();
  if (stored == null) {
    notifications = [];
    doc.save(notifications);
  } else {
    notifications = stored;
  }
  loaded = true;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

/** `(prev) => next`, or `null` when the change does not apply (unknown id). */
type FeedTransform = (prev: Notification[]) => Notification[] | null;

/**
 * Write-first, revisioned commit — see the module header. A conflict adopts the
 * newer feed and re-applies this store's own change over it, so a dismissal or
 * removal made in another tab is never silently overwritten.
 */
function mutate(transform: FeedTransform): boolean {
  ensureLoaded();
  for (let attempt = 0; attempt < 2; attempt++) {
    const next = transform(notifications);
    if (next == null) return false;
    if (next === notifications) return true;
    const result = doc.save(next);
    if (result.status === "ok") {
      notifications = next;
      emit();
      return true;
    }
    // Storage failure: memory keeps the last persisted truth.
    if (result.status === "error") return false;
    if (result.latest == null) break;
    notifications = result.latest;
    emit();
  }
  notifyStorageConflict();
  return false;
}

// A write from another tab lands here: adopt it so bell, drawer and screen converge.
doc.subscribeExternal(() => {
  if (!loaded) return;
  const { value, stale } = doc.current();
  if (!stale || value == null) return;
  notifications = value;
  emit();
});

ensureLoaded();

function touch(id: string, fn: (n: Notification) => Notification): boolean {
  return mutate((prev) => {
    if (!prev.some((notification) => notification.id === id)) return null;
    return prev.map((notification) => (notification.id === id ? fn(notification) : notification));
  });
}

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNotifications(): Notification[] {
  ensureLoaded();
  return notifications;
}

/** Stable snapshot for SSR/hydration (`useSyncExternalStore`). */
export function getServerNotifications(): Notification[] {
  return serverSnapshot;
}

/** Reset only this tab's runtime snapshot; persisted notifications stay untouched. */
export function resetNotificationRuntime(): void {
  notifications = serverSnapshot;
  loaded = true;
  emit();
}

export function addTaskCompletion(event: {
  taskId: string;
  title: string;
  projectId?: string;
  completedAt: string;
}): boolean {
  const id = `task-completed:${event.taskId}:${event.completedAt}`;
  return mutate((prev) => prev.some((n) => n.id === id) ? prev : [{
    id,
    origin: "system",
    title: `Completed: ${event.title}`,
    description: "Task completion saved in this browser.",
    time: "",
    read: false,
    kind: "task",
    severity: "success",
    taskCompletion: { taskId: event.taskId, projectId: event.projectId, completedAt: event.completedAt },
  }, ...prev]);
}

export function markRead(id: string): boolean {
  return touch(id, (notification) => ({ ...notification, read: true }));
}

export function markAllRead(): boolean {
  return mutate((prev) => prev.map((notification) => ({ ...notification, read: true })));
}

export function remove(id: string): boolean {
  return mutate((prev) => prev.filter((notification) => notification.id !== id));
}

export function clearAll(): boolean {
  return mutate(() => []);
}
