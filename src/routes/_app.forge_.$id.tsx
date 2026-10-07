import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";

export const Route = createFileRoute("/_app/forge_/$id")({
  head: ({ params }) => ({ meta: [{ title: `Forge #${params.id} — Arvo` }] }),
  component: ForgeDetailPage,
});

function ForgeDetailPage() {
  const { id } = Route.useParams();
  return <BuilderScreen buildId={id} />;
}
