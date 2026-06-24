import { Link, useNavigate } from "@tanstack/react-router";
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
          className="grid h-6 w-6 place-items-center rounded-md hover:bg-accent transition-colors"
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
  return (
    <div className="group relative rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-elevated hover:-translate-y-0.5 transition-all">
      <Link to="/projects/$id" params={{ id: p.id }} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg shrink-0">{p.icon}</span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-medium">{p.name}</h3>
              <p className="truncate text-[10.5px] text-muted-foreground">{p.description}</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-[10px] capitalize shrink-0">{p.status}</Badge>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{p.tasks.done}/{p.tasks.total} tasks</span>
            <span className="font-mono">{p.progress}%</span>
          </div>
          <Progress value={p.progress} className="h-1" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${h.bg} ${h.color}`}>
            <h.Icon className="h-2.5 w-2.5" /> {h.label}
          </span>
          <div className="flex items-center gap-2">
            {p.aiActive && (
              <span className="inline-flex items-center gap-1 text-[10px] text-primary">
                <Sparkles className="h-2.5 w-2.5" /> AI working
              </span>
            )}
            <span className="text-[10px] text-muted-foreground font-mono">{p.updatedAt}</span>
          </div>
        </div>
      </Link>

      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <ProjectMenu project={p} onDelete={onDelete} />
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
          <p className="truncate text-[10.5px] text-muted-foreground font-mono">Updated {p.updatedAt}</p>
        </div>
        <span className={`hidden sm:inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] shrink-0 ${h.bg} ${h.color}`}>
          <h.Icon className="h-2.5 w-2.5" /> {h.label}
        </span>
        <Badge variant="secondary" className="hidden md:inline-flex text-[10px] capitalize shrink-0">{p.status}</Badge>
        <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11px] shrink-0" asChild>
          <span>Open <ArrowRight className="h-3 w-3" /></span>
        </Button>
      </Link>
      <ProjectMenu project={p} onDelete={onDelete} />
    </div>
  );
}

export { healthMap };
