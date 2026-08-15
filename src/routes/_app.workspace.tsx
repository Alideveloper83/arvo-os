import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceScreen } from "@/domains/workspace";

export const Route = createFileRoute("/_app/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — Arvo" },
      { name: "description", content: "Chat with your AI team, review artifacts, and track project context in the Arvo workspace." },
      { property: "og:title", content: "Workspace — Arvo" },
      { property: "og:description", content: "Chat with your AI team, review artifacts, and track project context in the Arvo workspace." },
    ],
  }),
  component: WorkspacePage,
});

function WorkspacePage() {
  return <WorkspaceScreen />;
}
