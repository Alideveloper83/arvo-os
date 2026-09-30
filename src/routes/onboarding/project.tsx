import { createFileRoute } from "@tanstack/react-router";
import { ProjectScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/project")({
  head: () => ({ meta: [
    { title: "Create your first project — Arvo Onboarding" },
    { name: "description", content: "Create a first project and choose a useful starting template." },
    { property: "og:title", content: "Create your first project — Arvo Onboarding" },
    { property: "og:description", content: "Create a first project and choose a useful starting template." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProjectScreen,
});