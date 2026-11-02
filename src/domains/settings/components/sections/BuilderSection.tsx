import { Switch } from "@/shared/ui/switch";
import { Slider } from "@/shared/ui/slider";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

export function BuilderSection() {
  const [autoSave, setAutoSave] = usePersistedState(storageKeys.settings.builder.autoSave, true);
  const [concurrency, setConcurrency] = usePersistedState<number[]>(storageKeys.settings.builder.concurrency, [3]);
  const [pauseOnError, setPauseOnError] = usePersistedState(storageKeys.settings.builder.pauseOnError, true);

  return (
    <div className="space-y-1">
      <SectionHeader title="Forge" description="Saved for agent orchestration — not wired to a real engine yet, so these values are stored but not applied." />
      <Row label="Auto-save artifacts" description="Persist every generation.">
        <Switch checked={autoSave} onCheckedChange={setAutoSave} />
      </Row>
      <div className="py-3 border-b border-border/60">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-medium">Agent concurrency</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Max agents running in parallel.</p>
          </div>
          <span className="text-sm font-mono text-primary tabular-nums">{concurrency[0]}</span>
        </div>
        <Slider min={1} max={8} step={1} value={concurrency} onValueChange={setConcurrency} className="max-w-md" />
      </div>
      <Row label="Pause on error" description="Halt orchestration if an agent fails.">
        <Switch checked={pauseOnError} onCheckedChange={setPauseOnError} />
      </Row>
    </div>
  );
}
