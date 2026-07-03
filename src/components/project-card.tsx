import { useNavigate } from "@tanstack/react-router";
import {
  MoreHorizontal, CheckCircle2, AlertTriangle, AlertCircle, Sparkles,
  FolderKanban, Edit3, Copy, Archive, Trash2, Pin, ArrowRight, Zap, Play,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import type { Project, ProjectHealth } from "@/lib/mock-data";
import { Link } from "@tanstack/react-router";

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; dot: string; Icon: typeof CheckCircle2 }> = {
  healthy:   { label: "Healthy",   color: "text-success",     bg: "bg-success/10",     dot: "bg-success",     Icon: CheckCircle2 },
  attention: { label: "Attention", color: "text-warning",     bg: "bg-warning/10",     dot: "bg-warning",     Icon: AlertTriangle },
  risk:      { label: "At risk",   color: "text-destructive", bg: "bg-destructive/10", dot: "bg-destructive", Icon: AlertCircle },
};

function ProjectMenu({ project, onDelete }: { project: Project; onDelete?: () => void }) {
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          aria-label={`${project.name} actions`}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} collisionPadding={16} className="w-44 z-50" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => navigate({ to: "/projects/$id", params: { id: project.id } })}>
          <FolderKanban className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Open</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toast(`Pinned ${project.name}`)}>
          <Pin className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Pin</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toast(`Rename ${project.name}`)}>
          <Edit3 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Rename</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toast.success(`Duplicated ${project.name}`)}>
          <Copy className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Duplicate</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toast(`Archived ${project.name}`)}>
          <Archive className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Archive</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => { onDelete?.(); toast.error(`Deleted ${project.name}`); }}
        >
          <Trash2 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ProjectCard({ project: p, onDelete }: { project: Project; onDelete?: () => void }) {
  const h = healthMap[p.health];
  const navigate = useNavigate();
  const open = () => navigate({ to: "/projects/$id", params: { id: p.id } });

  return (
    <div
      onClick={open}
      className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-elevated hover:-translate-y-0.5 transition-all cursor-pointer"
    >
      {p.aiActive && (
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      )}

      <div className="flex items-start gap-3 px-4 pt-4">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-muted to-muted/40 border border-border/60 text-base leading-none">
          {p.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-sm font-medium leading-tight">{p.name}</h3>
            <span className={`h-1.5 w-1.5 rounded-full ${h.dot} shrink-0`} aria-label={h.label} />
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.description}</p>
        </div>
        <ProjectMenu project={p} onDelete={onDelete} />
      </div>

      <div className="mx-4 mt-3 flex items-center gap-2 rounded-md bg-primary/[0.06] border border-primary/10 px-2 py-1.5">
        <Sparkles className={`h-3 w-3 shrink-0 ${p.aiActive ? "text-primary" : "text-muted-foreground/60"}`} />
        <span className="min-w-0 truncate text-[10.5px] text-foreground/80">{p.lastAiActivity}</span>
        {p.aiActive && <span className="ml-auto shrink-0 text-[9px] font-mono text-primary uppercase tracking-wider">Live</span>}
      </div>

      <div className="px-4 pt-3 pb-2 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-[10.5px] text-muted-foreground">
            <span className="text-foreground font-medium tabular-nums">{p.tasks.done}</span>
            <span className="text-muted-foreground">/{p.tasks.total} tasks</span>
          </span>
          <span className="text-[10.5px] font-mono text-muted-foreground tabular-nums">{p.progress}%</span>
        </div>
        <Progress value={p.progress} className="h-1" />
      </div>

      <div className="mt-2 flex items-center gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5">
        <Badge variant="secondary" className="h-5 px-1.5 text-[10px] capitalize font-normal shrink-0">{p.stage}</Badge>
        {p.velocity !== undefined && p.velocity > 0 && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
            <Zap className="h-2.5 w-2.5" />{p.velocity}/wk
          </span>
        )}
        <span className="ml-auto text-[10px] text-muted-foreground font-mono tabular-nums shrink-0">{p.updatedAt}</span>
      </div>
    </div>
  );
}

export function ProjectRow({ project: p, onDelete }: { project: Project; onDelete?: () => void }) {
  const h = healthMap[p.health];
  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:border-primary/40 hover:bg-accent/20 transition-colors">
      <Link to="/projects/$id" params={{ id: p.id }} className="flex items-center gap-3 flex-1 min-w-0">
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-sm leading-none">{p.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium leading-tight">{p.name}</p>
            <span className={`h-1.5 w-1.5 rounded-full ${h.dot} shrink-0`} />
            {p.aiActive && (
              <span className="inline-flex items-center gap-1 text-[10px] text-primary shrink-0 font-mono uppercase tracking-wider">
                <Sparkles className="h-2.5 w-2.5" /> Live
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{p.lastAiActivity}</p>
        </div>
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono tabular-nums">
            <span className="text-foreground/80">{p.progress}%</span>
            <div className="w-16 h-1 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary/70" style={{ width: `${p.progress}%` }} />
            </div>
          </div>
        </div>
        <span className="hidden sm:inline text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums w-16 text-right">{p.updatedAt}</span>
        <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11px] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" asChild>
          <span>Open <ArrowRight className="h-3 w-3" /></span>
        </Button>
      </Link>
      <ProjectMenu project={p} onDelete={onDelete} />
    </div>
  );
}

/** Snapshot card used by Home's "Continue working" */
export function ProjectSnapshotCard({ project: p }: { project: Project }) {
  const h = healthMap[p.health];
  const navigate = useNavigate();
  const open = () => navigate({ to: "/projects/$id", params: { id: p.id } });

  return (
    <div
      onClick={open}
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
            <span className="tabular-nums">Opened {p.lastOpened}</span>
          </div>
        </div>
        <ProjectMenu project={p} />
      </div>

      <div className="mx-3.5 grid grid-cols-2 gap-2 text-[10.5px]">
        <div className="rounded-md border border-border/60 bg-muted/30 px-2 py-1.5">
          <p className="text-[9.5px] uppercase tracking-wider text-muted-foreground/80 font-medium">Current task</p>
          <p className="mt-0.5 truncate text-foreground/90">{p.currentTask}</p>
        </div>
        <div className="rounded-md border border-primary/15 bg-primary/[0.06] px-2 py-1.5">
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

      <div className="mt-1.5 flex items-center gap-2 border-t border-border/60 bg-muted/20 px-3.5 py-2">
        <span className="text-[10px] text-muted-foreground font-mono truncate">{p.resumeAction}</span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-6 gap-1 px-2 text-[10.5px] text-primary hover:text-primary hover:bg-primary/10"
          onClick={(e) => { e.stopPropagation(); open(); }}
        >
          <Play className="h-2.5 w-2.5 fill-current" /> Resume
        </Button>
      </div>
    </div>
  );
}

export { healthMap };
