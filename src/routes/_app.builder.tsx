import { createFileRoute } from "@tanstack/react-router";
import { BuilderScreen } from "@/domains/builder";

export const Route = createFileRoute("/_app/builder")({
  head: () => ({
    meta: [
      { title: "Builder — Arvo" },
      { name: "description", content: "Mission control for building software with AI agents." },
      { property: "og:title", content: "Builder — Arvo" },
      { property: "og:description", content: "Mission control for building software with AI agents." },
    ],
  }),
  component: BuilderPage,
});

export function BuilderPage() {
  return <BuilderScreen />;
}
