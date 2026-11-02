import type { Notification } from "../types/notification.types";

/**
 * Illustrative rows, not events.
 *
 * Arvo runs nothing in the background: it deploys, builds, researches, drafts
 * and regenerates nothing, so a real notification feed would be empty and any
 * "Deployment succeeded" row here would be a claim about work that never
 * happened. These seeds exist to show what each `kind` looks like once a real
 * producer exists, and every title says so. The `/notifications` screen labels
 * the feed as sample data for the same reason, and the Inbox — which derives
 * from actual Task, Knowledge, Memory and Agent records — is where real
 * activity is shown today.
 */
export const initialNotifications: Notification[] = [
  { id: "n1", title: "Sample: deploy alert", description: "Illustrative — Arvo has not deployed anything.", time: "2m", read: false, kind: "deploy", severity: "success", bucket: "today" },
  { id: "n2", title: "Sample: overdue task", description: "Real overdue tasks come from your board; this row is illustrative.", time: "1h", read: false, kind: "task", severity: "critical", bucket: "today" },
  { id: "n3", title: "Sample: agent result", description: "Illustrative — Arvo runs no agents in this build.", time: "3h", read: false, kind: "ai", severity: "important", bucket: "today" },
  { id: "n4", title: "Sample: research summary", description: "Illustrative — no research has been performed.", time: "5h", read: true, kind: "ai", severity: "info", bucket: "today" },
  { id: "n5", title: "Sample: preview build", description: "Illustrative — no branch has been built.", time: "Yesterday", read: true, kind: "deploy", severity: "success", bucket: "yesterday" },
  { id: "n6", title: "Sample: documentation update", description: "Illustrative — nothing has been generated.", time: "Yesterday", read: true, kind: "ai", severity: "info", bucket: "yesterday" },
  { id: "n7", title: "Sample: welcome notice", description: "Illustrative — shown so the feed shape is visible.", time: "2d", read: true, kind: "system", severity: "info", bucket: "earlier" },
];
