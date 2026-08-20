import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";

// /builder/:id renders the Builder mission control for a specific build id.
// The Builder domain owns build-scoped state; today all builds share the same
// mock dataset (see domains/builder/data/build-context.ts).
export const Route = createFileRoute("/_app/builder_/$id")({
  head: ({ params }) => {
    const title = `Build #${params.id} — Builder — Arvo`;
    const description = "Mission control for this build — track stages, agents, and artifacts.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: BuilderDetailPage,
});

function BuilderDetailPage() {
  const { id } = Route.useParams();
  return <BuilderScreen buildId={id} />;
}
