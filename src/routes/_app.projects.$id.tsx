import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft, MoreHorizontal, Sparkles, CheckCircle2, AlertTriangle, AlertCircle, FileText,
  CheckSquare, GitBranch, Activity, Settings as SettingsIcon, Hammer, MessageSquare,
  Plus, ExternalLink, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { initialProjects, initialActivity, initialTasks, type ProjectHealth } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/projects/$id")({
  head: ({ params }) => ({ meta: [{ title: `${initialProjects.find((p) => p.id === params.id)?.name || "Project"} — Arvo` }] }),
  component: ProjectDetailPage,
  notFoundComponent: () => <div className="p-8 text-center text-sm text-muted-foreground">Project not found</div>,
});

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; Icon: typeof CheckCircle2 }> = {
  healthy: { label: "Healthy", color: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
  attention: { label: "Needs Attention", color: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  risk: { label: "At Risk", color: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
};

function ProjectDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const project = initialProjects.find((p) => p.id === id);
  const [tab, setTab] = useState("overview");

  if (!project) {
    return (
      <div className="p-12 text-center">
        <p className="text-sm text-muted-foreground">Project not found.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate({ to: "/projects" })}>Back to projects</Button>
      </div>
    );
  }

  const h = healthMap[project.health];
  const tasks = initialTasks.filter((t) => t.projectId === project.id);

  return (
    <div>
      {/* Header */}
      <div className="border-b border-border px-4 sm:px-6 pt-4 pb-3">
        <Link to="/projects" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> All projects
        </Link>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-2xl shrink-0">{project.icon}</span>
            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight">{project.name}</h1>
              <p className="truncate text-xs text-muted-foreground">{project.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="secondary" className="text-[10px] capitalize">{project.status}</Badge>
            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${h.bg} ${h.color}`}>
              <h.Icon className="h-2.5 w-2.5" /> {h.label}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="mt-4">
          <TabsList className="h-9 bg-transparent p-0 gap-1 overflow-x-auto justify-start w-full sm:w-auto">
            {[
              { v: "overview", l: "Overview" },
              { v: "chat", l: "Chat" },
              { v: "builder", l: "Builder" },
              { v: "tasks", l: "Tasks" },
              { v: "documents", l: "Documents" },
              { v: "activity", l: "Activity" },
              { v: "settings", l: "Settings" },
            ].map((t) => (
              <TabsTrigger key={t.v} value={t.v} className="h-8 px-3 text-xs data-[state=active]:bg-accent">{t.l}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="mt-5">
            <OverviewTab project={project} tasks={tasks} />
          </TabsContent>
          <TabsContent value="chat" className="mt-5">
            <PlaceholderTab icon={MessageSquare} title="Project Chat" desc="Conversations scoped to this project." cta="Open Workspace" onClick={() => navigate({ to: "/workspace" })} />
          </TabsContent>
          <TabsContent value="builder" className="mt-5">
            <PlaceholderTab icon={Hammer} title="Builder Workspace" desc="Orchestrate AI agents to ship features for this project." cta="Coming next sprint" />
          </TabsContent>
          <TabsContent value="tasks" className="mt-5">
            <TasksTab tasks={tasks} />
          </TabsContent>
          <TabsContent value="documents" className="mt-5">
            <DocumentsTab />
          </TabsContent>
          <TabsContent value="activity" className="mt-5">
            <ActivityTab />
          </TabsContent>
          <TabsContent value="settings" className="mt-5">
            <SettingsTab project={project} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function OverviewTab({ project, tasks }: { project: typeof initialProjects[0]; tasks: typeof initialTasks }) {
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

function Stat({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
      <div className="mt-1">{sub}</div>
    </div>
  );
}

function PlaceholderTab({ icon: Icon, title, desc, cta, onClick }: { icon: typeof Hammer; title: string; desc: string; cta?: string; onClick?: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-primary/10 mb-3">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">{desc}</p>
      {cta && (
        <Button size="sm" className="mt-4 h-8" onClick={onClick}>{cta}</Button>
      )}
    </div>
  );
}

function TasksTab({ tasks }: { tasks: typeof initialTasks }) {
  const [items, setItems] = useState(tasks);
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-medium">All tasks</h3>
        <Button size="sm" className="h-7 text-[11px] gap-1"><Plus className="h-3 w-3" /> Add task</Button>
      </div>
      <ul className="divide-y divide-border">
        {items.map((t) => (
          <li key={t.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/20">
            <button onClick={() => setItems(items.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))} className={`h-4 w-4 rounded border ${t.done ? "bg-primary border-primary" : "border-border"} grid place-items-center`}>
              {t.done && <CheckSquare className="h-3 w-3 text-primary-foreground" />}
            </button>
            <span className={`flex-1 text-[12.5px] truncate ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.title}</span>
            <Badge variant="secondary" className={`text-[10px] ${t.priority === "high" ? "text-destructive" : ""}`}>{t.priority}</Badge>
            <span className="text-[10px] text-muted-foreground font-mono w-16 text-right shrink-0"><Clock className="inline h-3 w-3 mr-0.5" />{t.due}</span>
          </li>
        ))}
        {items.length === 0 && <li className="px-4 py-10 text-center text-xs text-muted-foreground">No tasks yet</li>}
      </ul>
    </div>
  );
}

function DocumentsTab() {
  const docs = [
    { name: "arvo-prd.md", size: "12 KB", updated: "2d" },
    { name: "wireframes-v2.fig", size: "1.4 MB", updated: "4d" },
    { name: "research-notes.pdf", size: "248 KB", updated: "1w" },
    { name: "competitive-analysis.md", size: "8 KB", updated: "2w" },
  ];
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-medium">Documents</h3>
        <Button size="sm" className="h-7 text-[11px] gap-1"><Plus className="h-3 w-3" /> Upload</Button>
      </div>
      <ul className="divide-y divide-border">
        {docs.map((d) => (
          <li key={d.name} className="px-4 py-2.5 flex items-center gap-3 hover:bg-accent/20">
            <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="flex-1 text-[12.5px] truncate">{d.name}</span>
            <span className="text-[10px] text-muted-foreground font-mono shrink-0">{d.size}</span>
            <span className="text-[10px] text-muted-foreground font-mono w-12 text-right shrink-0">{d.updated} ago</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActivityTab() {
  const icons: Record<string, typeof GitBranch> = { deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Sparkles, project: Activity };
  return (
    <div className="rounded-xl border border-border bg-card">
      <ul className="divide-y divide-border">
        {initialActivity.map((a) => {
          const Icon = icons[a.kind] || Activity;
          return (
            <li key={a.id} className="px-4 py-3 flex items-center gap-3">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted"><Icon className="h-3.5 w-3.5" /></div>
              <p className="flex-1 text-[12.5px] truncate"><span className="text-muted-foreground">You {a.text} </span><span className="font-medium">{a.target}</span></p>
              <span className="text-[10px] text-muted-foreground font-mono shrink-0">{a.time}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SettingsTab({ project }: { project: typeof initialProjects[0] }) {
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-medium">Project settings</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Edit metadata and preferences.</p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs">Name</label>
            <Input defaultValue={project.name} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs">Description</label>
            <Input defaultValue={project.description} className="h-9" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs font-medium">AI agents enabled</p>
            <p className="text-[11px] text-muted-foreground">Let agents work on this project autonomously.</p>
          </div>
          <Switch defaultChecked={project.aiActive} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm">Cancel</Button>
          <Button size="sm" onClick={() => toast.success("Saved")}>Save changes</Button>
        </div>
      </div>

      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <h3 className="text-sm font-medium text-destructive">Danger zone</h3>
        <p className="text-[11px] text-muted-foreground mt-1">Archive or delete this project. Cannot be undone.</p>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm">Archive</Button>
          <Button variant="destructive" size="sm" onClick={() => toast.error("Project deleted")}>Delete project</Button>
        </div>
      </div>
    </div>
  );
}

// silence unused
void ExternalLink;
