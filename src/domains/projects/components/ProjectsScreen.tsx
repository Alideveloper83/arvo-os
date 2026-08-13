import { Button } from "@/shared/ui/button";
import { Plus, FolderKanban, Activity, Clock, Pause, CheckCircle2 } from "lucide-react";
import { useProjectsState } from "../hooks/useProjectsState";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { ProjectsGrid } from "./ProjectsGrid";
import { NewProjectDialog } from "./NewProjectDialog";

export function ProjectsScreen() {
  const {
    q, setQ, status, setStatus, openNew, setOpenNew, view, setView,
    filtered, counts, addProject, remove,
  } = useProjectsState();

  const metrics = [
    { label: "Total", value: counts.all, Icon: FolderKanban, tone: "text-foreground" },
    { label: "Active", value: counts.active, Icon: Activity, tone: "text-primary" },
    { label: "Planning", value: counts.planning, Icon: Clock, tone: "text-warning" },
    { label: "Paused", value: counts.paused, Icon: Pause, tone: "text-muted-foreground" },
    { label: "Shipped", value: counts.shipped, Icon: CheckCircle2, tone: "text-success" },
  ];

  return (
    <div className="flex flex-col">
      {/* HERO / OVERVIEW STRIP */}
      <div className="border-b border-border bg-gradient-to-b from-card/60 to-transparent">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Workspace</p>
              <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">Projects</h1>
              <p className="mt-1 text-xs text-muted-foreground">Everything Arvo is building with you.</p>
            </div>
            <Button size="sm" className="h-8 gap-1.5" onClick={() => setOpenNew(true)}>
              <Plus className="h-3.5 w-3.5" /> New project
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {metrics.map((m) => (
              <div key={m.label} className="rounded-lg border border-border bg-card px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <m.Icon className={`h-3 w-3 ${m.tone}`} />
                  {m.label}
                </div>
                <p className={`mt-1 text-xl font-semibold tabular-nums ${m.tone}`}>{m.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ProjectsToolbar q={q} setQ={setQ} status={status} setStatus={setStatus} counts={counts} view={view} setView={setView} />

      <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
        <ProjectsGrid filtered={filtered} view={view} q={q} onCreate={() => setOpenNew(true)} onDelete={remove} />
      </div>

      <NewProjectDialog open={openNew} onOpenChange={setOpenNew} onCreate={addProject} />
    </div>
  );
}
