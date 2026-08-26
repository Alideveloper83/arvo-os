import { Switch } from "@/shared/ui/switch";
import { useTheme } from "@/shared/components/theme-provider";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { SectionHeader } from "../SectionHeader";
import { Row } from "../Row";

type ThemeMode = "dark" | "light" | "system";

const OPTIONS: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "light", label: "Light", Icon: Sun },
  { id: "system", label: "System", Icon: Monitor },
];

export function AppearanceSection() {
  const { theme, toggle } = useTheme();
  const [mode, setMode] = usePersistedState<ThemeMode>(storageKeys.settings.themeMode, "dark");
  const [reduceMotion, setReduceMotion] = usePersistedState(storageKeys.settings.reduceMotion, false);
  const [compact, setCompact] = usePersistedState(storageKeys.settings.compact, false);

  const applyMode = (m: ThemeMode) => {
    setMode(m);
    const target = m === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : m;
    if (target !== theme) toggle();
    toast(`Theme: ${m}`);
  };

  return (
    <div className="space-y-1">
      <SectionHeader title="Appearance" description="Customize how Arvo looks and feels." />
      <div className="space-y-1.5 py-2.5 border-b border-border/60">
        <p className="text-sm font-medium">Theme</p>
        <p className="text-[11px] text-muted-foreground">Follow your OS, or pick a specific mode.</p>
        <div className="grid grid-cols-3 gap-2 mt-2 max-w-md">
          {OPTIONS.map((o) => {
            const sel = mode === o.id;
            return (
              <button key={o.id} onClick={() => applyMode(o.id)}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs transition-colors ${sel ? "border-primary/60 bg-primary/5 text-foreground" : "border-border hover:bg-accent/50"}`}>
                <o.Icon className="h-4 w-4" />
                {o.label}
                {sel && <Check className="h-3 w-3 text-primary" />}
              </button>
            );
          })}
        </div>
      </div>
      <Row label="Reduce motion" description="Minimize animations across the app.">
        <Switch checked={reduceMotion} onCheckedChange={setReduceMotion} />
      </Row>
      <Row label="Compact mode" description="Tighter spacing and smaller fonts.">
        <Switch checked={compact} onCheckedChange={setCompact} />
      </Row>
    </div>
  );
}
