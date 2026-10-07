import { Link } from "@tanstack/react-router";
import { ArrowLeft, Activity, Brain, Bot, FolderKanban, Hammer, MessageSquare, Plug, Rocket, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { healthMap } from "./ProjectBadges";
import type { Project } from "../types/project.types";
import { ProjectProvider } from "../context/project-context";

export const PROJECT_SECTIONS = [
  { path: "", label: "Overview", Icon: FolderKanban },
  { path: "workspace", label: "Workspace", Icon: MessageSquare },
  { path: "forge", label: "Forge", Icon: Hammer },
  { path: "tasks", label: "Tasks", Icon: Activity },
  { path: "knowledge", label: "Knowledge", Icon: Brain },
  { path: "memory", label: "Memory", Icon: Brain },
  { path: "agents", label: "Agents", Icon: Bot },
  { path: "integrations", label: "Integrations", Icon: Plug },
  { path: "deployments", label: "Deployments", Icon: Rocket },
  { path: "activity", label: "Activity", Icon: Activity },
  { path: "settings", label: "Settings", Icon: Settings },
] as const;

export function ProjectShell({ project, active, children }: { project: Project; active: string; children: ReactNode }) {
  const health = healthMap[project.health];
  // The tasks board manages its own height; pin it to the remaining viewport instead of growing the page.
  const fitTasks = active === "tasks";

  return (
    <ProjectProvider project={project}>
      <div className={fitTasks ? "flex h-full min-h-0 flex-col" : undefined}>
      <div className="shrink-0 border-b border-border px-4 pb-3 pt-4 sm:px-6">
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
            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${health.bg} ${health.color}`}>
              <health.Icon className="h-2.5 w-2.5" /> {health.label}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Project actions"><span aria-hidden>•••</span></Button>
          </div>
        </div>
        <nav aria-label={`${project.name} project navigation`} className="mt-4 flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:thin] [scrollbar-color:var(--color-input)_transparent] [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--color-input)]">
          {PROJECT_SECTIONS.map(({ path, label, Icon }) => (
            <Link
              key={label}
              to={path ? "/projects/$id/$section" : "/projects/$id"}
              params={path ? { id: project.id, section: path } : { id: project.id }}
              className={`inline-flex h-8 shrink-0 items-center rounded-md px-3 text-xs transition-colors ${active === path ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}
              activeOptions={{ exact: true }}
            >
              <Icon className="mr-1.5 h-3 w-3" />{label}
            </Link>
          ))}
        </nav>
      </div>
      <div className={fitTasks ? "min-h-0 flex-1 px-4 pb-3 pt-3 sm:px-6" : "px-4 py-5 sm:px-6"}>{children}</div>
      </div>
    </ProjectProvider>
  );
}
