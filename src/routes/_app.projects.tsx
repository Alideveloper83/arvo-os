import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  Plus, Search, FolderPlus, FolderKanban, Activity, Clock, Pause, CheckCircle2,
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
import { initialProjects, type Project } from "@/lib/mock-data";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ProjectCard } from "@/components/project-card";

export const Route = createFileRoute("/_app/projects")({
  head: () => ({ meta: [{ title: "Projects — Arvo" }] }),
  component: ProjectsPage,
});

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

  const metrics = [
    { label: "Total", value: counts.all, Icon: FolderKanban, tone: "text-foreground" },
    { label: "Active", value: counts.active, Icon: Activity, tone: "text-primary" },
    { label: "Planning", value: counts.planning, Icon: Clock, tone: "text-warning" },
    { label: "Paused", value: counts.paused, Icon: Pause, tone: "text-muted-foreground" },
    { label: "Shipped", value: counts.shipped, Icon: CheckCircle2, tone: "text-success" },
  ];

  return (
    <div>
      <PageHeader
        title="Projects"
        description={`${counts.all} projects · ${counts.active} active`}
        actions={
          <Button size="sm" className="h-8 gap-1.5" onClick={() => setOpenNew(true)}>
            <Plus className="h-3.5 w-3.5" /> New project
          </Button>
        }
      />
      <div className="p-4 sm:p-6 space-y-5">
        {/* METRICS ROW */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-xl border border-border bg-card px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                <m.Icon className={`h-3 w-3 ${m.tone}`} />
                {m.label}
              </div>
              <p className={`mt-1 text-xl font-semibold ${m.tone}`}>{m.value}</p>
            </div>
          ))}
        </div>

        {/* SEARCH + FILTERS */}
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
