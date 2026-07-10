import { createFileRoute } from "@tanstack/react-router";
import { BuilderPage } from "./_app.builder";

// Alias route: /builder/:id reuses the main Builder mission control. In a
// real backend this would load a specific build; for now the UI is shared.
export const Route = createFileRoute("/_app/builder_/$id")({
  head: () => ({ meta: [{ title: "Builder — Arvo" }] }),
  component: BuilderPage,
});
