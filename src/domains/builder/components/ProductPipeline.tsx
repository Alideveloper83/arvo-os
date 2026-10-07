import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { cn } from "@/shared/utils/cn";
import { Waves, Check, ChevronRight, Loader2 } from "lucide-react";
import type { BuilderState } from "../hooks/useBuilderState";

export function ProductPipeline({ state }: { state: BuilderState }) {
  const { stagesState, active, setActive, paused } = state;

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Waves className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-widest">Product pipeline</h2>
          <span className="text-[10px] text-muted-foreground font-mono ml-1">← → to navigate</span>
        </div>
        <Badge variant="secondary" className="text-[10px]">{stagesState.filter(s => s.status === "done").length} of {stagesState.length} complete</Badge>
      </div>

      <div className="relative p-4">
        <div className="absolute top-1/2 left-8 right-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent -translate-y-1/2 pointer-events-none lg:block" />
        <div className="relative grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {stagesState.map((s, i) => {
            const isActive = s.id === active;
            const isDone = s.status === "done";
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={cn(
                  "group relative rounded-xl border p-3 text-left transition-all",
                  isActive && "border-primary/60 bg-primary/[0.06] shadow-[0_0_0_1px_var(--color-primary)]/20",
                  !isActive && isDone && "border-border bg-background/60 opacity-70 hover:opacity-100",
                  !isActive && !isDone && "border-dashed border-border bg-background/40 opacity-60 hover:opacity-100",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className={cn(
                    "grid h-7 w-7 place-items-center rounded-lg transition-colors",
                    isDone && "bg-success/15 text-success",
                    isActive && "bg-primary/20 text-primary",
                    !isActive && !isDone && "bg-muted text-muted-foreground",
                  )}>
                    {isDone ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                  </div>
                  <span className="font-mono text-[9px] text-muted-foreground">0{i + 1}</span>
                </div>
                <p className="mt-2.5 text-[13px] font-medium leading-tight">{s.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{s.short}</p>
                {isActive && (
                  <div className="mt-2 space-y-1.5">
                    <Progress value={s.progress} className="h-1" />
                    <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                      {!paused && <Loader2 className="h-2.5 w-2.5 animate-spin text-primary shrink-0" />}
                      {s.task}
                    </p>
                  </div>
                )}
                {i < stagesState.length - 1 && (
                  <ChevronRight className="absolute top-1/2 -right-2.5 h-3 w-3 -translate-y-1/2 text-border" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
