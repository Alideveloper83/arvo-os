import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceScreen } from "@/domains/workspace";

export const Route = createFileRoute("/_app/workspace")({
  head: () => {
    const description =
      "Your saved chats, kept in this browser. Replies are local canned text — no model is connected.";
    return {
      meta: [
        { title: "Workspace — Arvo" },
        { name: "description", content: description },
        { property: "og:title", content: "Workspace — Arvo" },
        { property: "og:description", content: description },
      ],
    };
  },
  component: WorkspaceScreen,
});
