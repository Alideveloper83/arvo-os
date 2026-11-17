import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/utils/cn";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { health } from "../data/builder-config";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

export function BuildHealth({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { overallHealth } = state;
  const { fixQaCoverage } = actions;

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-medium uppercase tracking-widest">Build health</h3>
        </div>
        <Badge variant="secondary" className="text-[10px] gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
          {health.length ? `Overall ${overallHealth}%` : "Unavailable"}
        </Badge>
      </div>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
        {health.length ? health.map((h) => (
          <div key={h.label} className="flex items-center gap-3">
            <span className="text-xs w-32 shrink-0 text-foreground/80">{h.label}</span>
            <div className="flex-1 h-1.5 rounded-full bg-muted/60 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  h.value >= 80 ? "bg-success" : h.value >= 60 ? "bg-warning" : "bg-destructive",
                )}
                style={{ width: `${h.value}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground w-9 text-right">{h.value}%</span>
          </div>
        )) : <p className="text-xs text-muted-foreground">No health metrics have been recorded.</p>}
      </div>
      <div className="px-4 pb-4">
        <div className="rounded-lg border border-warning/30 bg-warning/[0.06] p-3 flex items-start gap-2.5">
          <AlertTriangle className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
          <div className="min-w-0">
          <p className="text-xs font-medium">Build health is unavailable</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">A connected build provider must record health data before this view can report it.</p>
          </div>
          <Button size="sm" variant="ghost" className="h-6 text-[10px] shrink-0" onClick={fixQaCoverage} disabled>Unavailable</Button>
        </div>
      </div>
    </section>
  );
}
