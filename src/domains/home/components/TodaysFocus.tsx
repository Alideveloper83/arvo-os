import { useNavigate } from "@tanstack/react-router";
import { Target, ArrowRight, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import type { HomeFocusTask, HomeWorkload } from "@/app/read-models";

type Props = {
  tasks: HomeFocusTask[];
  workload: HomeWorkload;
  onComplete: (id: string) => void;
};

/**
 * The next five tasks ArVO would push you toward — read live from the task
 * board. Checking one marks the real task DONE; there is no local copy.
 */
export function TodaysFocus({ tasks, workload, onComplete }: Props) {
  const navigate = useNavigate();
  const total = workload.tasksDone + workload.openTasks;
  const pct = total ? Math.round((workload.tasksDone / total) * 100) : 0;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <Target className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Today's focus</h2>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">{workload.tasksDone}/{total} done</span>
        </div>
        <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">From your task boards</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="h-0.5 bg-muted">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        {tasks.length === 0 ? (
          <p className="px-4 py-5 text-center text-[11.5px] text-muted-foreground">Nothing in flight — every task is done or unstarted. Add work in a project's Tasks tab.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {tasks.map((t) => (
              <li key={t.id} className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent/20">
                <button
                  aria-label={`Mark ${t.title} as done`}
                  onClick={() => onComplete(t.id)}
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border border-border transition-all hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <Check className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-40" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] leading-tight text-foreground">{t.title}</p>
                  <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                    {t.projectName ?? "Unassigned"}
                    {t.status === "IN_PROGRESS" && " · in progress"}
                    {t.status === "REVIEW" && " · in review"}
                    {t.dueDate && ` · due ${t.dueDate.slice(5)}`}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[9.5px] uppercase text-muted-foreground/70">{t.priority}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 shrink-0 gap-1 px-2 text-[10.5px] text-primary opacity-0 transition-opacity hover:bg-primary/10 hover:text-primary focus:opacity-100 group-hover:opacity-100"
                  onClick={() => navigate({ to: "/projects/$id/$section", params: { id: t.projectId, section: "tasks" } })}
                >
                  Open <ArrowRight className="h-2.5 w-2.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
