import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";

export const Route = createFileRoute("/_app/forge")({
  head: () => ({ meta: [{ title: "Forge — Arvo" }] }),
  component: BuilderScreen,
});
