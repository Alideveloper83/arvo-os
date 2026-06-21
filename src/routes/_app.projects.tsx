import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Plus, MoreHorizontal, Search, CheckCircle2, AlertTriangle, AlertCircle, Sparkles,
  FolderKanban, Edit3, Copy, Archive, Trash2, FolderPlus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initialProjects, type ProjectHealth, type Project } from "@/lib/mock-data";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projects")({
  head: () => ({ meta: [{ title: "Projects — Arvo" }] }),
  component: ProjectsPage,
});

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; Icon: typeof CheckCircle2 }> = {
  healthy: { label: "Healthy", color: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
  attention: { label: "Needs Attention", color: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  risk: { label: "At Risk", color: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
};

type StatusFilter = "all" | Project["status"];

const statusFilters: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "planning", label: "Planning" },
  { id: "paused", label: "Paused" },
  { id: "shipped", label: "Shipped" },
];

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [openNew, setOpenNew] = useState(false);

  const filtered = useMemo(() => {
    return projects.filter((p) =>
      (status === "all" || p.status === status) &&
      p.name.toLowerCase().includes(q.toLowerCase())
    );
  }, [projects, q, status]);

  const counts = useMemo(() => ({
    all: projects.length,
    active: projects.filter((p) => p.status === "active").length,
    planning: projects.filter((p) => p.status === "planning").length,
    paused: projects.filter((p) => p.status === "paused").length,
    shipped: projects.filter((p) => p.status === "shipped").length,
  }), [projects]);

  const addProject = (p: Project) => setProjects((cur) => [p, ...cur]);
  const remove = (id: string) => setProjects((cur) => cur.filter((p) => p.id !== id));

  return (
    <div>
      <PageHeader
        title="Projects"
        description={`${projects.length} projects · ${counts.active} active`}
        actions={
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setOpenNew(true)}>
            <Plus className="h-3.5 w-3.5" /> New project
          </Button>
        }
      />
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects…" className="h-9 pl-8" />
          </div>
          <div className="flex gap-1 overflow-x-auto">
            {statusFilters.map((f) => (
              <button
                key={f.id}
                onClick={() => setStatus(f.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border transition-colors ${
                  status === f.id ? "border-primary/40 bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
                <span className="text-[10px] font-mono opacity-70">{counts[f.id as keyof typeof counts]}</span>
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState onCreate={() => setOpenNew(true)} hasQuery={q.length > 0} q={q} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filtered.map((p) => (
              <ProjectCard key={p.id} project={p} onDelete={() => remove(p.id)} />
            ))}
          </div>
        )}
      </div>

      <NewProjectDialog open={openNew} onOpenChange={setOpenNew} onCreate={addProject} />
    </div>
  );
}

function ProjectCard({ project: p, onDelete }: { project: Project; onDelete: () => void }) {
  const navigate = useNavigate();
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
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${h.bg} ${h.color}`}>
            <h.Icon className="h-2.5 w-2.5" /> {h.label}
          </span>
          <Badge variant="secondary" className="text-[10px] capitalize">{p.status}</Badge>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{p.tasks.done}/{p.tasks.total} tasks</span>
            <span className="font-mono">{p.progress}%</span>
          </div>
          <Progress value={p.progress} className="h-1" />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground font-mono">Updated {p.updatedAt}</span>
          {p.aiActive && (
            <span className="inline-flex items-center gap-1 text-[10px] text-primary">
              <Sparkles className="h-2.5 w-2.5" /> AI working
            </span>
          )}
        </div>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 right-3 grid h-6 w-6 place-items-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-accent transition-opacity"
            aria-label={`${p.name} actions`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}>
            <FolderKanban className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Open</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast(`Rename ${p.name}`)}>
            <Edit3 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast.success(`Duplicated ${p.name}`)}>
            <Copy className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Duplicate</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast(`Archived ${p.name}`)}>
            <Archive className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Archive</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => { onDelete(); toast.error(`Deleted ${p.name}`); }}>
            <Trash2 className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function EmptyState({ onCreate, hasQuery, q }: { onCreate: () => void; hasQuery: boolean; q: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted mb-3">
        <FolderPlus className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">
        {hasQuery ? `No projects match "${q}"` : "No projects yet"}
      </p>
      <p className="text-xs text-muted-foreground mt-1">
        {hasQuery ? "Try a different search or status filter." : "Create your first project to get started."}
      </p>
      {!hasQuery && (
        <Button size="sm" className="mt-4 h-8 gap-1.5" onClick={onCreate}>
          <Plus className="h-3.5 w-3.5" /> Create project
        </Button>
      )}
    </div>
  );
}

const icons = ["🚀", "✨", "📦", "🧠", "💡", "🎯", "📚", "💸", "🛠️", "🌱"];

function NewProjectDialog({
  open, onOpenChange, onCreate,
}: { open: boolean; onOpenChange: (v: boolean) => void; onCreate: (p: Project) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("product");
  const [visibility, setVisibility] = useState("private");
  const [icon, setIcon] = useState("🚀");
  const [errors, setErrors] = useState<{ name?: string }>({});

  const reset = () => { setName(""); setDescription(""); setCategory("product"); setVisibility("private"); setIcon("🚀"); setErrors({}); };

  const submit = () => {
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = "Project name is required";
    else if (name.trim().length < 2) errs.name = "Must be at least 2 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const project: Project = {
      id: `p-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || "No description yet.",
      progress: 0,
      status: "planning",
      health: "healthy",
      updatedAt: "just now",
      lastAiActivity: "—",
      aiActive: false,
      tasks: { total: 0, done: 0 },
      icon,
    };
    onCreate(project);
    toast.success(`Created ${project.name}`);
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create new project</DialogTitle>
          <DialogDescription>Set up a new workspace for your idea. You can change everything later.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Icon</Label>
            <div className="flex flex-wrap gap-1.5">
              {icons.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`h-8 w-8 rounded-md grid place-items-center text-base transition-all ${icon === i ? "bg-primary/15 ring-1 ring-primary" : "bg-muted hover:bg-accent"}`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs">Project name <span className="text-destructive">*</span></Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => { setName(e.target.value); if (errors.name) setErrors({}); }}
              placeholder="e.g. Student Budget Tracker"
              className="h-9"
              autoFocus
            />
            {errors.name && <p className="text-[11px] text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc" className="text-xs">Description</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              className="min-h-[72px] text-xs resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="research">Research</SelectItem>
                  <SelectItem value="content">Content</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Visibility</Label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="workspace">Workspace</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={submit}>Create project</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
