import { Progress } from "@/shared/ui/progress";
import { timeAgo } from "@/shared/utils/time";
import type { ProjectSnapshot } from "@/app/read-models";
import { useProjectActions } from "../hooks/useProjectActions";
import { healthMap } from "./ProjectBadges";
import { ProjectContextMenu } from "./ProjectContextMenu";

/** Compact card used in the horizontally scrolling "Recently opened" rail. */
export function ProjectMiniCard({ snapshot: s }: { snapshot: ProjectSnapshot }) {
  const p = s.project;
  const h = s.health ? healthMap[s.health] : null;
  const actions = useProjectActions(p);

  return (
    <ProjectContextMenu actions={actions} project={p}>
      <button
        onClick={actions.onOpen}
        className="group w-[210px] shrink-0 snap-start rounded-lg border border-border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-elevated hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-border/60 bg-muted/40 text-[13px] leading-none">{p.icon}</span>
          <span className="truncate text-[12.5px] font-medium flex-1 min-w-0">{p.name}</span>
          {h && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${h.dot}`} aria-label={h.label} />}
        </div>
        <p className="mt-2 truncate text-[10.5px] text-muted-foreground">{s.currentTask ?? `${s.tasksOpen} open task${s.tasksOpen === 1 ? "" : "s"}`}</p>
        {s.tasksTotal > 0 ? (
          <>
            <Progress value={s.progress ?? 0} className="mt-2 h-1 transition-all duration-500" />
            <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-mono text-muted-foreground tabular-nums">
              <span>{s.progress}%</span>
              <span className="truncate">Updated {timeAgo(s.lastTouchedAt ?? "")}</span>
            </div>
          </>
        ) : (
          <div className="mt-2.5 text-[9.5px] font-mono text-muted-foreground">Updated {timeAgo(s.lastTouchedAt ?? "")}</div>
        )}
      </button>
    </ProjectContextMenu>
  );
}
