import { createFileRoute } from "@tanstack/react-router";
import { Route as BuilderRoute } from "./_app.builder";

// Alias route: /builder/:id re-uses the main Builder mission control page.
export const Route = createFileRoute("/_app/builder_/$id")({
  head: () => ({ meta: [{ title: "Builder — Arvo" }] }),
  component: BuilderRoute.options.component!,
});
