import type { Notification } from "../types/notification.types";

export const initialNotifications: Notification[] = [
  { id: "n1", title: "Deployment succeeded", description: "arvo-landing shipped to production", time: "2m", read: false, kind: "deploy", severity: "success", bucket: "today" },
  { id: "n2", title: "Task overdue", description: "Finish Builder Workspace design", time: "1h", read: false, kind: "task", severity: "critical", bucket: "today" },
  { id: "n3", title: "PRD ready for review", description: "Arvo drafted Student Budget Tracker PRD v0.1", time: "3h", read: false, kind: "ai", severity: "important", bucket: "today" },
  { id: "n4", title: "Research completed", description: "Notion AI teardown — 12 findings ready", time: "5h", read: true, kind: "ai", severity: "info", bucket: "today" },
  { id: "n5", title: "Preview built", description: "feature/builder-workspace on preview URL", time: "Yesterday", read: true, kind: "deploy", severity: "success", bucket: "yesterday" },
  { id: "n6", title: "Documentation generated", description: "API reference regenerated for arvo-core", time: "Yesterday", read: true, kind: "ai", severity: "info", bucket: "yesterday" },
  { id: "n7", title: "Welcome to Arvo", description: "Your workspace is live", time: "2d", read: true, kind: "system", severity: "info", bucket: "earlier" },
];
