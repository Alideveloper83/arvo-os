import { findProject, useProjectChatCount } from "@/app/read-models";
import { BuilderScreen } from "@/domains/builder";
import { ProjectAgents } from "@/domains/agents";
import { KnowledgeScreen } from "@/domains/knowledge";
import { ProjectMemory } from "@/domains/memory";
import { ProjectActivity, ProjectSettings, useProjectRegistry } from "@/domains/projects";
import { TasksScreen } from "@/domains/tasks";
import { WorkspaceScreen } from "@/domains/workspace";

/**
 * Project section composition.
 *
 * `/projects/$id/$section` has one job: pick the screen that owns the section.
 * That is cross-domain composition, so it lives in the app layer and the route
 * file stays a wrapper. Every branch renders a screen exported by its own domain
 * barrel — the router reaches no domain internals.
 */
export function ProjectSectionOutlet({ id, section }: { id: string; section: string }) {
  // Reactive read: Settings writes through the registry, and its dirty-state /
  // danger-zone labels must re-render from the live record, not a click-time snapshot.
  const record = useProjectRegistry(id);
  // The delete confirmation counts this project's chats; the app layer composes
  // it so the projects domain never reaches into workspace data itself.
  const chatCount = useProjectChatCount(id);

  if (section === "workspace") return <WorkspaceScreen projectId={id} />;
  if (section === "forge") return <BuilderScreen buildId={findProject(id)?.id ?? id} />;
  if (section === "tasks") return <TasksScreen projectId={id} />;
  if (section === "knowledge") return <KnowledgeScreen projectId={id} />;
  if (section === "memory") return <ProjectMemory projectId={id} />;
  if (section === "agents") return <ProjectAgents projectId={id} />;
  if (section === "activity") return <ProjectActivity projectId={id} />;
  if (section === "settings") {
    if (!record) return <ProjectSectionPlaceholder section={section} />;
    return <ProjectSettings project={record} chatCount={chatCount} />;
  }
  return <ProjectSectionPlaceholder section={section} />;
}

function ProjectSectionPlaceholder({ section }: { section: string }) {
  const labels: Record<string, string> = {
    integrations: "Project Integrations",
    deployments: "Project Deployments",
  };
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <h2 className="text-sm font-medium">{labels[section] ?? "Project section"}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        This project-scoped surface is reserved for the next implementation phase.
      </p>
    </div>
  );
}
