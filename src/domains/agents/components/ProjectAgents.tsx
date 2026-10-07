import { findProject } from "@/app/read-models";
import { AgentWorkspace } from "./AgentWorkspace";

/** Project → Agents section: only this project's agents, strictly isolated by projectId. */
export function ProjectAgents({ projectId }: { projectId: string }) {
  const projectName = findProject(projectId)?.name ?? "this project";
  return (
    <AgentWorkspace
      projectId={projectId}
      grouped={false}
      container="project"
      title="Project Agents"
      subtitle={`Specialists scoped to ${projectName}. Universal agents stay in the global Agent Center.`}
    />
  );
}
