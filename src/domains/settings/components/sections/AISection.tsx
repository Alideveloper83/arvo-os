import { Switch } from "@/shared/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

export function AISection() {
  const [model, setModel] = usePersistedState(storageKeys.settings.defaultModel, "Claude Sonnet 4");
  const [mode, setMode] = usePersistedState(storageKeys.settings.defaultMode, "build");
  const [autoRoute, setAutoRoute] = usePersistedState(storageKeys.settings.autoRoute, true);
  const [memory, setMemory] = usePersistedState(storageKeys.settings.memory, true);

  return (
    <div className="space-y-1">
      <SectionHeader title="AI" description="Defaults recorded on new chats. Arvo's AI surfaces are demo-only — no real model calls happen yet." />
      <Row label="Default model" description="Recorded on chats you create.">
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger className="h-8 w-52 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["Claude Sonnet 4", "GPT-4o", "Gemini 1.5 Pro", "Llama 3.1 405B"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </Row>
      <Row label="Default AI mode" description="Which mode new conversations open in.">
        <Select value={mode} onValueChange={setMode}>
          <SelectTrigger className="h-8 w-40 text-xs capitalize"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["build", "research", "plan", "design", "debug", "review", "deploy", "brainstorm"].map((m) => (
              <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
      <Row label="Auto-route tasks" description="Let Arvo pick the best model per task.">
        <Switch checked={autoRoute} onCheckedChange={setAutoRoute} />
      </Row>
      <Row label="Long-term memory" description="Remember decisions across sessions.">
        <Switch checked={memory} onCheckedChange={setMemory} />
      </Row>
    </div>
  );
}
