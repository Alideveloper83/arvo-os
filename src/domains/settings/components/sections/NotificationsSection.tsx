import { Switch } from "@/shared/ui/switch";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { NOTIFICATION_DEFAULTS } from "../../data/settings.constants";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

const ITEMS: { key: keyof typeof NOTIFICATION_DEFAULTS; label: string; desc: string }[] = [
  { key: "system", label: "System updates", desc: "Product news and downtime alerts." },
  { key: "project", label: "Project activity", desc: "Changes to your projects." },
  { key: "tasks", label: "Task reminders", desc: "Due dates and overdue tasks." },
  { key: "deploys", label: "Deployments", desc: "Build, preview, and production deploys." },
  { key: "ai", label: "Agent completions", desc: "When an AI workflow finishes." },
  { key: "digest", label: "Weekly digest", desc: "Summary every Monday morning." },
];

export function NotificationsSection() {
  const [prefs, setPrefs] = usePersistedState(storageKeys.settings.notifications, NOTIFICATION_DEFAULTS);

  return (
    <div className="space-y-1">
      <SectionHeader title="Notifications" description="Decide what interrupts your flow." />
      {ITEMS.map((i) => (
        <Row key={i.key} label={i.label} description={i.desc}>
          <Switch checked={prefs[i.key]} onCheckedChange={(v) => setPrefs({ ...prefs, [i.key]: v })} />
        </Row>
      ))}
    </div>
  );
}
