import { createFileRoute } from "@tanstack/react-router";
import { DashboardScreen } from "@/domains/dashboard";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Arvo" },
      { name: "description", content: "Workspace metrics, activity and AI suggestions across your Arvo projects." },
      { property: "og:title", content: "Dashboard — Arvo" },
      { property: "og:description", content: "Workspace metrics, activity and AI suggestions across your Arvo projects." },
    ],
  }),
  component: DashboardScreen,
});
