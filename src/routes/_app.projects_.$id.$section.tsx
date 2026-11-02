import { createFileRoute } from "@tanstack/react-router";
import { ProjectSectionOutlet } from "@/app/layouts/ProjectSectionOutlet";

export const Route = createFileRoute("/_app/projects_/$id/$section")({
  component: ProjectSectionPage,
});

/** Rendered inside the parent project route's ProjectShell via its Outlet. */
function ProjectSectionPage() {
  const { id, section } = Route.useParams();
  return <ProjectSectionOutlet id={id} section={section} />;
}
