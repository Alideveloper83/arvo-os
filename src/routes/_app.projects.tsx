import { createFileRoute } from "@tanstack/react-router";
import { ProjectsScreen } from "@/domains/projects";

export const Route = createFileRoute("/_app/projects")({
  head: () => ({
    meta: [
      { title: "Projects — Arvo AI Operating System" },
      { name: "description", content: "Every project Arvo is building with you: status, health, progress and agent activity in one hub." },
      { property: "og:title", content: "Projects — Arvo" },
      { property: "og:description", content: "Every project Arvo is building with you, with status, health and progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsScreen,
});
