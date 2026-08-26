/**
 * Public API for the Notifications domain.
 *
 * `initialNotifications` and `NotificationSeverity` are exported for the app
 * shell's notifications drawer, which renders a preview of the same feed. The
 * persisted `useNotifications` hook, the filters and the row components are
 * internal to the domain.
 */
export { NotificationsScreen } from "./components/NotificationsScreen";

export { initialNotifications } from "./data/notifications.mock";
export type {
  Notification,
  NotificationKind,
  NotificationSeverity,
} from "./types/notification.types";
