import { FileText, CheckSquare, Plus, Sparkles } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import type { Project, TaskItem } from "../types/project.types";

function Stat({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
      <div className="mt-1">{sub}</div>
    </div>
  );
}

export function ProjectOverview({ project, tasks }: { project: Project; tasks: TaskItem[] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pb-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-sm font-medium">Project summary</h3>
          <p className="mt-2 text-[13px] text-foreground/85 leading-relaxed">
            {project.name} is currently <strong className="font-medium">{project.status}</strong> with {project.progress}% of milestones complete.
            Last AI activity was {project.lastAiActivity}. The most recent shipping focus is closing out the active task list and pushing a preview deploy.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="Progress" value={`${project.progress}%`} sub={<Progress value={project.progress} className="h-1 mt-2" />} />
          <Stat label="Tasks" value={`${project.tasks.done}/${project.tasks.total}`} sub={<span className="text-[10px] text-muted-foreground font-mono">{project.tasks.total - project.tasks.done} open</span>} />
          <Stat label="Last AI" value={project.lastAiActivity} sub={<span className="text-[10px] text-muted-foreground font-mono">{project.aiActive ? "active" : "idle"}</span>} />
          <Stat label="Updated" value={project.updatedAt} sub={<span className="text-[10px] text-muted-foreground font-mono capitalize">{project.status}</span>} />
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-medium">Recent files</h3>
            <Button variant="ghost" size="sm" className="h-7 text-[11px]"><Plus className="h-3 w-3 mr-1" /> Upload</Button>
          </div>
          <ul className="divide-y divide-border">
            {["arvo-prd.md", "wireframes-v2.fig", "research-notes.pdf"].map((f) => (
              <li key={f} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/30 transition-colors">
                <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-[12px] flex-1 truncate">{f}</span>
                <span className="text-[10px] text-muted-foreground font-mono">2d ago</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-xl border border-border bg-card">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-medium">Open tasks</h3>
            <span className="text-[10px] text-muted-foreground font-mono">{tasks.filter((t) => !t.done).length}</span>
          </div>
          <ul className="divide-y divide-border">
            {tasks.slice(0, 4).map((t) => (
              <li key={t.id} className="px-4 py-2.5 flex items-start gap-2.5">
                <CheckSquare className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${t.done ? "text-success" : "text-muted-foreground"}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[12px] truncate ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.title}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">Due {t.due}</p>
                </div>
              </li>
            ))}
            {tasks.length === 0 && <li className="px-4 py-6 text-center text-[11px] text-muted-foreground">No tasks yet</li>}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <h3 className="text-sm font-medium">AI status</h3>
          </div>
          <p className="text-[11.5px] text-muted-foreground leading-relaxed">
            {project.aiActive
              ? "An agent is currently working on this project. Most recent run completed " + project.lastAiActivity + "."
              : "No agents are running. Start a conversation in the Workspace to delegate work."}
          </p>
          <Button size="sm" className="mt-3 h-7 text-[11px] w-full">Open Workspace</Button>
        </div>
      </aside>
    </div>
  );
}
