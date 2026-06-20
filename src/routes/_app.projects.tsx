import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, MoreHorizontal, Filter, Search, CheckCircle2, AlertTriangle, AlertCircle, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { initialProjects, type ProjectHealth } from "@/lib/mock-data";
import { useState } from "react";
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

function ProjectsPage() {
  const [q, setQ] = useState("");
  const projects = initialProjects.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader
        title="Projects"
        description={`${initialProjects.length} projects · ${initialProjects.filter((p) => p.status === "active").length} active`}
        actions={
          <>
            <Button variant="outline" size="sm" className="h-8 gap-1.5"><Filter className="h-3.5 w-3.5" /> Filter</Button>
            <Button size="sm" className="h-8 gap-1.5" onClick={() => toast.success("Project created")}><Plus className="h-3.5 w-3.5" /> New project</Button>
          </>
        }
      />
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects…" className="h-9 pl-8" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {projects.map((p) => {
            const h = healthMap[p.health];
            return (
              <Link
                to="/projects/$id"
                params={{ id: p.id }}
                key={p.id}
                className="group relative rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-lg shrink-0">{p.icon}</span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium">{p.name}</h3>
                      <p className="truncate text-[10.5px] text-muted-foreground">{p.description}</p>
                    </div>
                  </div>
                  <button onClick={(e) => { e.preventDefault(); }} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-accent">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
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
            );
          })}
        </div>

        {projects.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-xs text-muted-foreground">
            No projects match "{q}"
          </div>
        )}
      </div>
    </div>
  );
}
