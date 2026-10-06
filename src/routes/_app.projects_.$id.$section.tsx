import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";
import { KnowledgeScreen } from "@/domains/knowledge";
import { ProjectShell } from "@/domains/projects";
import { SkillsScreen } from "@/domains/skills";
import { TasksScreen } from "@/domains/tasks";
import { WorkspaceScreen } from "@/domains/workspace";
import { findProject } from "@/domains/projects/state/project-store";

export const Route = createFileRoute("/_app/projects_/$id/$section")({
  component: ProjectSectionPage,
});

function ProjectSectionPage() {
  const { id, section } = Route.useParams();
  const project = findProject(id);

  if (!project) {
    return <div className="p-12 text-center text-sm text-muted-foreground">Project not found.</div>;
  }

  const content = section === "workspace"
    ? <WorkspaceScreen />
    : section === "forge"
      ? <BuilderScreen buildId={project.id} />
      : section === "tasks"
        ? <TasksScreen />
        : section === "knowledge"
          ? <KnowledgeScreen />
          : <ProjectSectionPlaceholder section={section} />;

  return <ProjectShell project={project} active={section}>{content}</ProjectShell>;
}

function ProjectSectionPlaceholder({ section }: { section: string }) {
  const labels: Record<string, string> = {
    memory: "Project Memory",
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
