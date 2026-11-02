import { Switch } from "@/shared/ui/switch";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { SHORTCUTS } from "../../data/settings.constants";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

export function KeyboardSection() {
  const [enabled, setEnabled] = usePersistedState(storageKeys.settings.keyboardEnabled, true);
  return (
    <div className="space-y-3">
      <SectionHeader title="Keyboard" description="Every shortcut registered in this build." />
      <Row label="Enable shortcuts" description="Turns the global ⌘K command-palette shortcut on or off.">
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </Row>
      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {SHORTCUTS.map((s) => (
          <div key={s.keys} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-xs">{s.label}</span>
            <kbd className="text-[10.5px] font-mono border border-border rounded px-2 py-0.5 bg-background">{s.keys}</kbd>
          </div>
        ))}
      </div>
    </div>
  );
}
