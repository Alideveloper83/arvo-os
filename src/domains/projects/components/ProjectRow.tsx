import { Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { timeAgo } from "@/shared/utils/time";
import type { ProjectSnapshot } from "@/app/read-models";
import { useProjectActions } from "../hooks/useProjectActions";
import { healthMap } from "./ProjectBadges";
import { ProjectContextMenu, ProjectMenuButton } from "./ProjectContextMenu";

export function ProjectRow({ snapshot: s }: { snapshot: ProjectSnapshot }) {
  const p = s.project;
  const h = s.health ? healthMap[s.health] : null;
  const actions = useProjectActions(p);
  const live = s.agentsActive > 0;
  return (
    <ProjectContextMenu actions={actions} project={p}>
      <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:border-primary/40 hover:bg-accent/20 transition-colors">
        <Link to="/projects/$id" params={{ id: p.id }} className="flex items-center gap-3 flex-1 min-w-0">
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-sm leading-none">{p.icon}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium leading-tight">{p.name}</p>
              {h && <span className={`h-1.5 w-1.5 rounded-full ${h.dot} shrink-0`} aria-label={h.label} />}
              {live && (
                <span className="inline-flex items-center gap-1 text-[10px] text-primary shrink-0 font-mono uppercase tracking-wider">
                  <Sparkles className="h-2.5 w-2.5" /> Live
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
              {s.lastAgentActivity ? `${s.lastAgentActivity.text} · ${timeAgo(s.lastAgentActivity.at)}` : `${s.tasksOpen} open task${s.tasksOpen === 1 ? "" : "s"}`}
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono tabular-nums">
              <span className="text-foreground/80 w-9 text-right">{s.progress == null ? "—" : `${s.progress}%`}</span>
              <div className="w-16 h-1 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary/70" style={{ width: `${s.progress ?? 0}%` }} />
              </div>
            </div>
          </div>
          <span className="hidden sm:inline text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums w-16 text-right">{timeAgo(s.lastTouchedAt ?? "")}</span>
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11px] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" asChild>
            <span>Open <ArrowRight className="h-3 w-3" /></span>
          </Button>
        </Link>
        <ProjectMenuButton project={p} actions={actions} />
      </div>
    </ProjectContextMenu>
  );
}
