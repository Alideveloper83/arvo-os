import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeScreen } from "@/domains/knowledge";

export const Route = createFileRoute("/_app/knowledge")({
  head: () => ({
    meta: [
      { title: "Knowledge — Arvo" },
      { name: "description", content: "Your second brain: notes, collections and sources with semantic search." },
      { property: "og:title", content: "Knowledge — Arvo" },
      { property: "og:description", content: "Your second brain: notes, collections and sources with semantic search." },
    ],
  }),
  component: KnowledgeScreen,
});
