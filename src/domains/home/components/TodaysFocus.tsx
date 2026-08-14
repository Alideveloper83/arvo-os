import { useNavigate } from "@tanstack/react-router";
import { Target, ArrowRight, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { initialFocus } from "../data/home.mock";

type Props = { focusDone: string[]; focusCompleted: number; toggleFocus: (id: string) => void };

export function TodaysFocus({ focusDone, focusCompleted, toggleFocus }: Props) {
  const navigate = useNavigate();
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <Target className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Today's focus</h2>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">{focusCompleted}/{initialFocus.length}</span>
        </div>
        <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">Prioritized by Arvo</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="h-0.5 bg-muted">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${(focusCompleted / initialFocus.length) * 100}%` }} />
        </div>
        <ul className="divide-y divide-border/60">
          {initialFocus.map((f) => {
            const done = focusDone.includes(f.id);
            return (
              <li key={f.id} className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent/20">
                <button
                  aria-label={done ? `Mark ${f.title} as not done` : `Mark ${f.title} as done`}
                  onClick={() => toggleFocus(f.id)}
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${done ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/60"}`}
                >
                  {done && <Check className="h-3 w-3" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[12.5px] leading-tight ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{f.title}</p>
                  <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{f.hint}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 shrink-0 gap-1 px-2 text-[10.5px] text-primary opacity-0 transition-opacity hover:bg-primary/10 hover:text-primary focus:opacity-100 group-hover:opacity-100"
                  onClick={() => navigate({ to: f.path })}
                >
                  Open <ArrowRight className="h-2.5 w-2.5" />
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
