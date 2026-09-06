import { createFileRoute } from "@tanstack/react-router";
import { ProjectDetailScreen } from "@/domains/projects";
import { findProject } from "@/app/read-models";

export const Route = createFileRoute("/_app/projects_/$id")({
  head: ({ params }) => {
    const project = findProject(params.id);
    const title = `${project?.name || "Project"} — Arvo`;
    const description = project?.description || "Project workspace inside Arvo: tasks, documents, activity and agent status.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProjectDetailPage,
  notFoundComponent: () => <div className="p-8 text-center text-sm text-muted-foreground">Project not found</div>,
});

function ProjectDetailPage() {
  const { id } = Route.useParams();
  return <ProjectDetailScreen id={id} />;
}
