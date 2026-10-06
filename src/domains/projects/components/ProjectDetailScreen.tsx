import { Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { Button } from "@/shared/ui/button";
import { initialTasks } from "../data/projects.mock";
import { findProject } from "../state/project-store";
import { ProjectOverview } from "./ProjectOverview";
import { ProjectShell } from "./ProjectShell";

export function ProjectDetailScreen({ id }: { id: string }) {
  const navigate = useNavigate();
  const { section } = useParams({ strict: false }) as { section?: string };
  const project = findProject(id);

  if (!project) {
    return (
      <div className="p-12 text-center">
        <p className="text-sm text-muted-foreground">Project not found.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate({ to: "/projects" })}>Back to projects</Button>
      </div>
    );
  }

  return (
    <ProjectShell project={project} active={section ?? ""}>
      {section ? (
        <Outlet />
      ) : (
        <ProjectOverview project={project} tasks={initialTasks.filter((task) => task.projectId === project.id)} />
      )}
    </ProjectShell>
  );
}
