import { Sparkles, Play, Clock } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { Button } from "@/shared/ui/button";
import type { Project } from "../types/project.types";
import { useProjectActions } from "../hooks/useProjectActions";
import { healthMap } from "./ProjectBadges";
import { ProjectContextMenu, ProjectMenuButton } from "./ProjectContextMenu";

/** Snapshot card used by Home's "Continue working" */
export function ProjectSnapshotCard({ project: p }: { project: Project }) {
  const h = healthMap[p.health];
  const actions = useProjectActions(p);

  return (
    <ProjectContextMenu actions={actions} pinned={!!p.pinned}>
      <div
        onClick={actions.onOpen}
        className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-elevated transition-all cursor-pointer"
      >
        {p.aiActive && (
          <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
        )}
        <div className="flex items-start gap-3 p-3.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-muted to-muted/40 border border-border/60 text-base leading-none">
            {p.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-[13px] font-medium leading-tight">{p.name}</h3>
              <span className={`h-1.5 w-1.5 rounded-full ${h.dot} shrink-0`} />
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
              <Badge variant="secondary" className="h-4 px-1.5 text-[9.5px] font-normal">{p.stage}</Badge>
              <span className="opacity-40">·</span>
              <span className="tabular-nums truncate">Opened {p.lastOpened}</span>
            </div>
          </div>
          <ProjectMenuButton project={p} actions={actions} />
        </div>

        <div className="mx-3.5 grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="rounded-md border border-border/60 bg-muted/30 px-2 py-1.5 min-w-0">
            <p className="text-[9.5px] uppercase tracking-wider text-muted-foreground/80 font-medium">Current task</p>
            <p className="mt-0.5 truncate text-foreground/90">{p.currentTask}</p>
          </div>
          <div className="rounded-md border border-primary/15 bg-primary/[0.06] px-2 py-1.5 min-w-0">
            <p className="text-[9.5px] uppercase tracking-wider text-primary/80 font-medium flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5" /> Last AI
            </p>
            <p className="mt-0.5 truncate text-foreground/90">{p.lastAiActivity}</p>
          </div>
        </div>

        <div className="px-3.5 pt-2.5 pb-2 space-y-1">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] text-muted-foreground">
              <span className="text-foreground font-medium tabular-nums">{p.tasks.done}</span>
              <span className="text-muted-foreground">/{p.tasks.total} tasks</span>
            </span>
            <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{p.progress}%</span>
          </div>
          <Progress value={p.progress} className="h-1" />
        </div>

        <div className="mt-1.5 flex items-center gap-2 border-t border-border/60 bg-muted/20 px-3.5 py-2 min-w-0">
          <span className="text-[10px] text-muted-foreground font-mono truncate min-w-0 flex-1">{p.resumeAction}</span>
          {p.eta && p.eta !== "—" && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/60 px-1.5 py-0.5 text-[9.5px] font-mono text-muted-foreground tabular-nums">
              <Clock className="h-2.5 w-2.5" /> ETA {p.eta}
            </span>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="h-6 gap-1 px-2 text-[10.5px] text-primary hover:text-primary hover:bg-primary/10 shrink-0"
            onClick={(e) => { e.stopPropagation(); actions.onOpen(); }}
          >
            <Play className="h-2.5 w-2.5 fill-current" /> Resume
          </Button>
        </div>
      </div>
    </ProjectContextMenu>
  );
}
