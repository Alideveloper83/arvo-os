import { useNavigate } from "@tanstack/react-router";
import {
  MoreHorizontal, CheckCircle2, AlertTriangle, AlertCircle, Sparkles,
  FolderKanban, Edit3, Copy, Archive, Trash2, Pin, ArrowRight,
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

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; Icon: typeof CheckCircle2 }> = {
  healthy: { label: "Healthy", color: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
  attention: { label: "Needs Attention", color: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  risk: { label: "At Risk", color: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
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
      <DropdownMenuContent align="end" className="w-44" onClick={(e) => e.stopPropagation()}>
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
      className="group relative flex flex-col rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-elevated hover:-translate-y-0.5 transition-all cursor-pointer"
    >
      {/* HEADER — one clean baseline: icon+name (flex-1), badge, menu */}
      <div className="flex items-start gap-3">
        <span className="text-xl shrink-0 leading-none mt-0.5">{p.icon}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium leading-tight">{p.name}</h3>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.description}</p>
        </div>
        <Badge variant="secondary" className="shrink-0 h-5 px-1.5 text-[10px] capitalize font-normal">
          {p.status}
        </Badge>
        <ProjectMenu project={p} onDelete={onDelete} />
      </div>

      {/* PROGRESS */}
      <div className="mt-5 space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-muted-foreground">
            <span className="text-foreground font-medium">{p.tasks.done}</span>
            <span className="text-muted-foreground">/{p.tasks.total} tasks</span>
          </span>
          <span className="text-[11px] font-mono text-muted-foreground">{p.progress}%</span>
        </div>
        <Progress value={p.progress} className="h-1" />
      </div>

      {/* META — last AI activity + health */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${h.bg} ${h.color}`}>
          <h.Icon className="h-2.5 w-2.5" /> {h.label}
        </span>
        <span className="min-w-0 truncate text-[10.5px] text-primary inline-flex items-center gap-1">
          {p.aiActive && <Sparkles className="h-2.5 w-2.5 shrink-0" />}
          <span className="truncate">{p.lastAiActivity}</span>
        </span>
      </div>
    </div>
  );
}

export function ProjectRow({ project: p, onDelete }: { project: Project; onDelete?: () => void }) {
  const h = healthMap[p.health];
  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:border-primary/40 hover:bg-accent/30 transition-colors">
      <Link to="/projects/$id" params={{ id: p.id }} className="flex items-center gap-3 flex-1 min-w-0">
        <span className="text-base shrink-0">{p.icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{p.name}</p>
            {p.aiActive && (
              <span className="inline-flex items-center gap-1 text-[10px] text-primary shrink-0">
                <Sparkles className="h-2.5 w-2.5" /> AI
              </span>
            )}
          </div>
          <p className="truncate text-[10.5px] text-primary/90">{p.lastAiActivity}</p>
        </div>
        <span className={`hidden sm:inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] shrink-0 ${h.bg} ${h.color}`}>
          <h.Icon className="h-2.5 w-2.5" /> {h.label}
        </span>
        <Badge variant="secondary" className="hidden md:inline-flex text-[10px] capitalize shrink-0">{p.status}</Badge>
        <span className="hidden sm:inline text-[10px] text-muted-foreground font-mono shrink-0">{p.updatedAt}</span>
        <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11px] shrink-0" asChild>
          <span>Open <ArrowRight className="h-3 w-3" /></span>
        </Button>
      </Link>
      <ProjectMenu project={p} onDelete={onDelete} />
    </div>
  );
}

export { healthMap };
