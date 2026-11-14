import { SectionHeader } from "../SectionHeader";

const ITEMS = [
  ["GitHub", "Repository and pull-request access."],
  ["Vercel", "Deployment access."],
  ["Supabase", "Database and authentication access."],
  ["Figma", "Design-file access."],
] as const;

/** Provider connections are unavailable until real authenticated integrations exist. */
export function ConnectionsSection() {
  return <div className="space-y-3">
    <SectionHeader title="Connections" description="No provider connections are configured." />
    <div className="space-y-2">{ITEMS.map(([name, description]) => (
      <div key={name} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
        <div className="flex items-center gap-3 min-w-0"><div className="h-8 w-8 shrink-0 rounded-md bg-muted grid place-items-center text-xs font-mono">{name[0]}</div><div><p className="text-sm font-medium">{name}</p><p className="text-[11px] text-muted-foreground">{description}</p></div></div>
        <span className="text-[10px] text-muted-foreground">Not connected</span>
      </div>
    ))}</div>
  </div>;
}
