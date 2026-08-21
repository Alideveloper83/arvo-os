import { createFileRoute } from "@tanstack/react-router";
import { AssistantScreen } from "@/domains/assistant";

export const Route = createFileRoute("/_app/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant — Arvo" },
      { name: "description", content: "Chat with the Arvo Agent across your projects, tasks and knowledge." },
      { property: "og:title", content: "AI Assistant — Arvo" },
      { property: "og:description", content: "Chat with the Arvo Agent across your projects, tasks and knowledge." },
    ],
  }),
  component: AssistantScreen,
});
