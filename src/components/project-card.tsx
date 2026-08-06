import { useNavigate, Link } from "@tanstack/react-router";
import {
  MoreHorizontal, CheckCircle2, AlertTriangle, AlertCircle, Sparkles,
  FolderKanban, Edit3, Copy, Archive, Trash2, Pin, ArrowRight, Zap, Play,
  Hammer, MessageSquare, Smile, PinOff, Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { toast } from "sonner";
import type { Project, ProjectHealth } from "@/lib/mock-data";

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; dot: string; Icon: typeof CheckCircle2 }> = {
  healthy:   { label: "Healthy",   color: "text-success",     bg: "bg-success/10",     dot: "bg-success",     Icon: CheckCircle2 },
  attention: { label: "Attention", color: "text-warning",     bg: "bg-warning/10",     dot: "bg-warning",     Icon: AlertTriangle },
  risk:      { label: "At risk",   color: "text-destructive", bg: "bg-destructive/10", dot: "bg-destructive", Icon: AlertCircle },
};

type ProjectActions = {
  onOpen: () => void;
  onOpenBuilder: () => void;
  onOpenWorkspace: () => void;
  onRename: () => void;
  onChangeIcon: () => void;
  onDuplicate: () => void;
  onTogglePin: () => void;
  onArchive: () => void;
  onDelete: () => void;
};

function useProjectActions(p: Project, onDelete?: () => void): ProjectActions {
  const navigate = useNavigate();
  return {
    onOpen: () => navigate({ to: "/projects/$id", params: { id: p.id } }),
    onOpenBuilder: () => { toast(`Opening builder for ${p.name}`); navigate({ to: "/builder" }); },
    onOpenWorkspace: () => { toast(`Opening workspace for ${p.name}`); navigate({ to: "/workspace" }); },
    onRename: () => toast(`Rename ${p.name}`),
    onChangeIcon: () => toast(`Change icon for ${p.name}`),
    onDuplicate: () => toast.success(`Duplicated ${p.name}`),
    onTogglePin: () => toast(p.pinned ? `Unpinned ${p.name}` : `Pinned ${p.name}`),
    onArchive: () => toast(`Archived ${p.name}`),
    onDelete: () => { onDelete?.(); toast.error(`Deleted ${p.name}`); },
  };
}

function ProjectMenuButton({ project, actions }: { project: Project; actions: ProjectActions }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          aria-label={`${project.name} actions`}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-48 z-50" onClick={(e) => e.stopPropagation()}>
        <ProjectMenuItems actions={actions} pinned={!!project.pinned} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProjectMenuItems({ actions, pinned }: { actions: ProjectActions; pinned: boolean }) {
  const items: Array<[string, typeof FolderKanban, () => void]> = [
    ["Open", FolderKanban, actions.onOpen],
    ["Open Builder", Hammer, actions.onOpenBuilder],
    ["Open Workspace", MessageSquare, actions.onOpenWorkspace],
  ];
  const restBefore: Array<[string, typeof FolderKanban, () => void]> = [
    ["Rename", Edit3, actions.onRename],
    ["Change icon", Smile, actions.onChangeIcon],
    ["Duplicate", Copy, actions.onDuplicate],
    [pinned ? "Unpin" : "Pin", pinned ? PinOff : Pin, actions.onTogglePin],
    ["Archive", Archive, actions.onArchive],
  ];
  return (
    <>
      {items.map(([label, Icon, run]) => (
        <DropdownMenuItem key={label} onClick={run}>
          <Icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{label}</span>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      {restBefore.map(([label, Icon, run]) => (
        <DropdownMenuItem key={label} onClick={run}>
          <Icon className="mr-2 h-3.5 w-3.5" /><span className="text-xs">{label}</span>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={actions.onDelete}>
        <Trash2 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Delete</span>
      </DropdownMenuItem>
    </>
  );
}

function ProjectContextMenu({ actions, pinned, children }: { actions: ProjectActions; pinned: boolean; children: React.ReactNode }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={actions.onOpen}><FolderKanban className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onOpenBuilder}><Hammer className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open Builder</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onOpenWorkspace}><MessageSquare className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open Workspace</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={actions.onRename}><Edit3 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Rename</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onChangeIcon}><Smile className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Change icon</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onDuplicate}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Duplicate</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onTogglePin}>{pinned ? <PinOff className="mr-2 h-3.5 w-3.5" /> : <Pin className="mr-2 h-3.5 w-3.5" />}<span className="text-xs">{pinned ? "Unpin" : "Pin"}</span></ContextMenuItem>
        <ContextMenuItem onClick={actions.onArchive}><Archive className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Archive</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem className="text-destructive focus:text-destructive" onClick={actions.onDelete}>
          <Trash2 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Delete</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function ProjectCard({ project: p, onDelete }: { project: Project; onDelete?: () => void }) {
  const h = healthMap[p.health];
  const actions = useProjectActions(p, onDelete);

  return (
    <ProjectContextMenu actions={actions} pinned={!!p.pinned}>
      <div
        onClick={actions.onOpen}
        className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-elevated hover:-translate-y-0.5 transition-all cursor-pointer focus-within:ring-2 focus-within:ring-ring/40"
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
              {p.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.description}</p>
          </div>
          <ProjectMenuButton project={p} actions={actions} />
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

        <div className="mt-2 flex items-center gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 min-w-0">
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] capitalize font-normal shrink-0">{p.stage}</Badge>
          {p.velocity !== undefined && p.velocity > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground font-mono shrink-0">
              <Zap className="h-2.5 w-2.5" />{p.velocity}/wk
            </span>
          )}
          <span className="ml-auto text-[10px] text-muted-foreground font-mono tabular-nums shrink-0 truncate">{p.updatedAt}</span>
        </div>
      </div>
    </ProjectContextMenu>
  );
}

export function ProjectRow({ project: p, onDelete }: { project: Project; onDelete?: () => void }) {
  const h = healthMap[p.health];
  const actions = useProjectActions(p, onDelete);
  return (
    <ProjectContextMenu actions={actions} pinned={!!p.pinned}>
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
        <ProjectMenuButton project={p} actions={actions} />
      </div>
    </ProjectContextMenu>
  );
}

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

/** Compact card used in the horizontally scrolling "Recently opened" rail. */
export function ProjectMiniCard({ project: p }: { project: Project }) {
  const h = healthMap[p.health];
  const actions = useProjectActions(p);

  return (
    <ProjectContextMenu actions={actions} pinned={!!p.pinned}>
      <button
        onClick={actions.onOpen}
        className="group w-[210px] shrink-0 snap-start rounded-lg border border-border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-elevated hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-border/60 bg-muted/40 text-[13px] leading-none">{p.icon}</span>
          <span className="truncate text-[12.5px] font-medium flex-1 min-w-0">{p.name}</span>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${h.dot}`} />
        </div>
        <p className="mt-2 truncate text-[10.5px] text-muted-foreground">{p.currentTask}</p>
        <Progress value={p.progress} className="mt-2 h-1 transition-all duration-500" />
        <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-mono text-muted-foreground tabular-nums">
          <span>{p.progress}%</span>
          <span className="truncate">Opened {p.lastOpened}</span>
        </div>
      </button>
    </ProjectContextMenu>
  );
}

export { healthMap };
