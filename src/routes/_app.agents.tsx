import { createFileRoute } from "@tanstack/react-router";
import { AgentCenter } from "@/domains/agents";

export const Route = createFileRoute("/_app/agents")({
  head: () => ({
    meta: [
      { title: "Agents — Arvo" },
      { name: "description", content: "Your AI workforce: identities, capabilities and assigned work across ArVO." },
      { property: "og:title", content: "Agents — Arvo" },
      { property: "og:description", content: "Your AI workforce: identities, capabilities and assigned work across ArVO." },
    ],
  }),
  component: AgentCenter,
});
