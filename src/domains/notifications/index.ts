/**
 * Public API for the Notifications domain.
 *
 * The app shell's notifications drawer and the `/notifications` screen both
 * consume the same authoritative store through `useNotificationsData()` and
 * the same severity presentation map — there is no separate preview copy of
 * the feed.
 */
export { NotificationsScreen } from "./components/NotificationsScreen";

export { useNotificationsData, type NotificationFilter } from "./hooks/useNotifications";
export { severityStyles } from "./lib/severity-styles";
export { addTaskCompletion } from "./state/notification-store";

export type {
  Notification,
  NotificationKind,
  NotificationSeverity,
} from "./types/notification.types";
