import { Sparkles, Pin, Zap } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { timeAgo } from "@/shared/utils/time";
import type { ProjectSnapshot } from "@/app/read-models";
import { useProjectActions } from "../hooks/useProjectActions";
import { healthMap } from "./ProjectBadges";
import { ProjectContextMenu, ProjectMenuButton } from "./ProjectContextMenu";

export function ProjectCard({ snapshot: s }: { snapshot: ProjectSnapshot }) {
  const p = s.project;
  const h = s.health ? healthMap[s.health] : null;
  const actions = useProjectActions(p);
  const live = s.agentsActive > 0;

  return (
    <ProjectContextMenu actions={actions} project={p}>
      <div
        onClick={actions.onOpen}
        className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-elevated hover:-translate-y-0.5 transition-all cursor-pointer focus-within:ring-2 focus-within:ring-ring/40"
      >
        {live && (
          <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
        )}

        <div className="flex items-start gap-3 px-4 pt-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-muted to-muted/40 border border-border/60 text-base leading-none">
            {p.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-medium leading-tight">{p.name}</h3>
              {h && <span className={`h-1.5 w-1.5 rounded-full ${h.dot} shrink-0`} aria-label={h.label} />}
              {p.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.description}</p>
          </div>
          <ProjectMenuButton project={p} actions={actions} />
        </div>

        <div className="mx-4 mt-3 flex items-center gap-2 rounded-md bg-primary/[0.06] border border-primary/10 px-2 py-1.5">
          <Sparkles className={`h-3 w-3 shrink-0 ${live ? "text-primary" : "text-muted-foreground/60"}`} />
          <span className="min-w-0 truncate text-[10.5px] text-foreground/80">
            {s.lastAgentActivity ? `${s.lastAgentActivity.text} · ${timeAgo(s.lastAgentActivity.at)}` : "No agent activity yet"}
          </span>
          {live && <span className="ml-auto shrink-0 text-[9px] font-mono text-primary uppercase tracking-wider">Live</span>}
        </div>

        <div className="px-4 pt-3 pb-2 space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[10.5px] text-muted-foreground">
              <span className="text-foreground font-medium tabular-nums">{s.tasksDone}</span>
              <span className="text-muted-foreground">/{s.tasksTotal} tasks</span>
            </span>
            <span className="text-[10.5px] font-mono text-muted-foreground tabular-nums">{s.progress == null ? "—" : `${s.progress}%`}</span>
          </div>
          <Progress value={s.progress ?? 0} className="h-1" />
        </div>

        <div className="mt-2 flex items-center gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 min-w-0">
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] capitalize font-normal shrink-0">{s.stage}</Badge>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground font-mono shrink-0">
            <Zap className="h-2.5 w-2.5" />{live ? `${s.agentsActive} active` : `${s.agentsTotal} idle`}
          </span>
          <span className="ml-auto text-[10px] text-muted-foreground font-mono tabular-nums shrink-0 truncate">Updated {timeAgo(s.lastTouchedAt ?? "")}</span>
        </div>
      </div>
    </ProjectContextMenu>
  );
}
