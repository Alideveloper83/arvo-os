import { Activity, CheckCircle2, Clock, FolderKanban, Pause, Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function ProjectsOverviewHeader({
  counts,
  onCreate,
}: {
  counts: { total: number; active: number; planning: number; paused: number; shipped: number };
  onCreate: () => void;
}) {
  const metrics = [
    { label: "Total", value: counts.total, Icon: FolderKanban, tone: "text-foreground" },
    { label: "Active", value: counts.active, Icon: Activity, tone: "text-primary" },
    { label: "Planning", value: counts.planning, Icon: Clock, tone: "text-warning" },
    { label: "Paused", value: counts.paused, Icon: Pause, tone: "text-muted-foreground" },
    { label: "Shipped", value: counts.shipped, Icon: CheckCircle2, tone: "text-success" },
  ];
  return (
    <div className="border-b border-border bg-gradient-to-b from-card/60 to-transparent">
      <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Workspace
            </p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">Projects</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Everything Arvo is building with you.
            </p>
          </div>
          <Button size="sm" className="h-8 gap-1.5" onClick={onCreate}>
            <Plus className="h-3.5 w-3.5" /> New project
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {metrics.map(({ label, value, Icon, tone }) => (
            <div key={label} className="rounded-lg border border-border bg-card px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <Icon className={`h-3 w-3 ${tone}`} />
                {label}
              </div>
              <p className={`mt-1 text-xl font-semibold tabular-nums ${tone}`}>{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
