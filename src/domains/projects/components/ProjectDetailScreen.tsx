import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, MoreHorizontal, MessageSquare, Hammer } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { initialProjects, initialTasks } from "../data/projects.mock";
import { healthMap } from "./ProjectBadges";
import { ProjectOverview } from "./ProjectOverview";
import { ProjectTasks } from "./ProjectTasks";
import { ProjectActivity } from "./ProjectActivity";
import { ProjectSettings } from "./ProjectSettings";
import { ProjectDocuments } from "./ProjectDocuments";

const TABS = [
  { v: "overview", l: "Overview" },
  { v: "chat", l: "Chat" },
  { v: "builder", l: "Builder" },
  { v: "tasks", l: "Tasks" },
  { v: "documents", l: "Documents" },
  { v: "activity", l: "Activity" },
  { v: "settings", l: "Settings" },
];

export function ProjectDetailScreen({ id }: { id: string }) {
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

        <Tabs value={tab} onValueChange={setTab} className="mt-4">
          <TabsList className="h-9 bg-transparent p-0 gap-1 overflow-x-auto justify-start w-full sm:w-auto">
            {TABS.map((t) => (
              <TabsTrigger key={t.v} value={t.v} className="h-8 px-3 text-xs data-[state=active]:bg-accent">{t.l}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="mt-5">
            <ProjectOverview project={project} tasks={tasks} />
          </TabsContent>
          <TabsContent value="chat" className="mt-5">
            <PlaceholderTab icon={MessageSquare} title="Project Chat" desc="Conversations scoped to this project." cta="Open Workspace" onClick={() => navigate({ to: "/workspace" })} />
          </TabsContent>
          <TabsContent value="builder" className="mt-5">
            <PlaceholderTab icon={Hammer} title="Builder Workspace" desc="Orchestrate AI agents to ship features for this project." cta="Open Builder" onClick={() => navigate({ to: "/builder" })} />
          </TabsContent>
          <TabsContent value="tasks" className="mt-5">
            <ProjectTasks tasks={tasks} />
          </TabsContent>
          <TabsContent value="documents" className="mt-5">
            <ProjectDocuments />
          </TabsContent>
          <TabsContent value="activity" className="mt-5">
            <ProjectActivity />
          </TabsContent>
          <TabsContent value="settings" className="mt-5">
            <ProjectSettings project={project} />
          </TabsContent>
        </Tabs>
      </div>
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
      {cta && <Button size="sm" className="mt-4 h-8" onClick={onClick}>{cta}</Button>}
    </div>
  );
}
