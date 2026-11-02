import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { CONN_DEFAULTS } from "../../data/settings.constants";
import { SectionHeader } from "../SectionHeader";

const ITEMS: { key: keyof typeof CONN_DEFAULTS; name: string; desc: string }[] = [
  { key: "github", name: "GitHub", desc: "Sync code and pull requests." },
  { key: "vercel", name: "Vercel", desc: "One-click deploys." },
  { key: "supabase", name: "Supabase", desc: "Managed Postgres and auth." },
  { key: "figma", name: "Figma", desc: "Import designs into Forge." },
];

/**
 * Demo state only. Arvo has no real provider connections or OAuth flows yet;
 * these switches record a local preference so the layout can be validated.
 * Nothing here connects to GitHub, Vercel, Supabase or Figma.
 */
export function ConnectionsSection() {
  const [conn, setConn] = usePersistedState(storageKeys.settings.connections, CONN_DEFAULTS);
  const toggle = (k: keyof typeof CONN_DEFAULTS) => {
    setConn({ ...conn, [k]: !conn[k] });
    toast(conn[k] ? `Demo toggle off: ${k}` : `Demo toggle on: ${k}`);
  };
  return (
    <div className="space-y-3">
      <SectionHeader title="Connections" description="Demo only — no real provider is connected." />
      <div className="space-y-2">
        {ITEMS.map((i) => (
          <div key={i.key} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-8 w-8 shrink-0 rounded-md bg-muted grid place-items-center text-xs font-mono">{i.name[0]}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{i.name}</p>
                  {conn[i.key] && <Badge variant="secondary" className="text-[10px]"><Check className="h-2.5 w-2.5 mr-0.5 text-success" />Enabled (demo)</Badge>}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">{i.desc}</p>
              </div>
            </div>
            <Button variant={conn[i.key] ? "outline" : "default"} size="sm" className="h-7 text-xs shrink-0" onClick={() => toggle(i.key)}>
              {conn[i.key] ? "Disable" : "Enable (demo)"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
