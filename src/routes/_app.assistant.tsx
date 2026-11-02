import { createFileRoute } from "@tanstack/react-router";
import { AssistantScreen } from "@/domains/assistant";

export const Route = createFileRoute("/_app/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant — Arvo" },
      { name: "description", content: "A fixed sample assistant screen: canned replies, with no model connected in this build." },
      { property: "og:title", content: "AI Assistant — Arvo" },
      { property: "og:description", content: "A fixed sample assistant screen: canned replies, with no model connected in this build." },
    ],
  }),
  component: AssistantScreen,
});
