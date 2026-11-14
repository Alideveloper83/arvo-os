import { createFileRoute } from "@tanstack/react-router";
import { AssistantScreen } from "@/domains/assistant";

export const Route = createFileRoute("/_app/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant — Arvo" },
      { name: "description", content: "AI Assistant — unavailable until a model provider is connected." },
      { property: "og:title", content: "AI Assistant — Arvo" },
      { property: "og:description", content: "AI Assistant — unavailable until a model provider is connected." },
    ],
  }),
  component: AssistantScreen,
});
