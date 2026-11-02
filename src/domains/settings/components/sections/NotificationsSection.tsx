import { Switch } from "@/shared/ui/switch";
import { toast } from "sonner";
import { setPref, useNotificationPrefs, type NotificationPrefs } from "@/shared/state/notification-prefs";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

const ITEMS: { key: keyof NotificationPrefs; label: string; desc: string; soon?: boolean }[] = [
  { key: "system", label: "System updates", desc: "Product news and status notices in your feed." },
  { key: "project", label: "Project activity", desc: "Changes to your projects in your feed." },
  { key: "tasks", label: "Task reminders", desc: "Due dates and overdue tasks in your feed." },
  { key: "deploys", label: "Deployments", desc: "Build, preview, and production deploy events." },
  { key: "ai", label: "Agent completions", desc: "When an AI workflow finishes." },
  { key: "digest", label: "Weekly digest", desc: "Coming soon — Arvo has no email delivery yet.", soon: true },
];

/**
 * These toggles gate what the in-app notification feed displays (bell,
 * drawer, /notifications). They do not enable or disable any external
 * delivery channel — Arvo has none.
 */
export function NotificationsSection() {
  const prefs = useNotificationPrefs();

  const toggle = (key: keyof NotificationPrefs, value: boolean) => {
    if (!setPref(key, value)) toast.error("Couldn't save — browser storage is full or blocked.");
  };

  return (
    <div className="space-y-1">
      <SectionHeader
        title="Notifications"
        description="Choose which categories appear in your in-app notification feed."
      />
      {ITEMS.map((i) => (
        <Row key={i.key} label={i.label} description={i.desc}>
          <Switch checked={prefs[i.key]} onCheckedChange={(v) => toggle(i.key, v)} disabled={i.soon} />
        </Row>
      ))}
    </div>
  );
}
