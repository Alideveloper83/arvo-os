import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";

// Alias route: /builder/:id reuses the main Builder mission control. In a
// real backend this would load a specific build; for now the UI is shared.
export const Route = createFileRoute("/_app/builder_/$id")({
  head: () => ({
    meta: [
      { title: "Build #042 — Builder — Arvo" },
      { name: "description", content: "Mission control for this build — track stages, agents, and artifacts." },
      { property: "og:title", content: "Build #042 — Builder — Arvo" },
      { property: "og:description", content: "Mission control for this build — track stages, agents, and artifacts." },
    ],
  }),
  component: BuilderDetailPage,
});

function BuilderDetailPage() {
  const { id } = Route.useParams();
  return <BuilderScreen buildId={id} />;
}
