import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";
import { ProjectAgents } from "@/domains/agents";
import { KnowledgeScreen } from "@/domains/knowledge";
import { ProjectMemory } from "@/domains/memory";
import { ProjectActivity } from "@/domains/projects/components/ProjectActivity";
import { SkillsScreen } from "@/domains/skills";
import { TasksScreen } from "@/domains/tasks";
import { WorkspaceScreen } from "@/domains/workspace";
import { findProject } from "@/domains/projects/state/project-store";

export const Route = createFileRoute("/_app/projects_/$id/$section")({
  component: ProjectSectionPage,
});

/** Rendered inside the parent project route's ProjectShell via its Outlet. */
function ProjectSectionPage() {
  const { id, section } = Route.useParams();

  if (section === "workspace") return <WorkspaceScreen />;
  if (section === "forge") return <BuilderScreen buildId={findProject(id)?.id ?? id} />;
  if (section === "tasks") return <TasksScreen projectId={id} />;
  if (section === "knowledge") return <KnowledgeScreen projectId={id} />;
  if (section === "memory") return <ProjectMemory projectId={id} />;
  if (section === "agents") return <ProjectAgents projectId={id} />;
  if (section === "activity") return <ProjectActivity projectId={id} />;
  return <ProjectSectionPlaceholder section={section} />;
}

function ProjectSectionPlaceholder({ section }: { section: string }) {
  const labels: Record<string, string> = {
    agents: "Project Agents",
    integrations: "Project Integrations",
    deployments: "Project Deployments",
    activity: "Project Activity",
    settings: "Project Settings",
  };
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <h2 className="text-sm font-medium">{labels[section] ?? "Project section"}</h2>
      <p className="mt-1 text-xs text-muted-foreground">This project-scoped surface is reserved for the next implementation phase.</p>
    </div>
  );
}
