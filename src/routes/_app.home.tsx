import { createFileRoute } from "@tanstack/react-router";
import { HomeScreen } from "@/domains/home";

export const Route = createFileRoute("/_app/home")({
  head: () => ({
    meta: [
      { title: "Home — Arvo AI Operating System" },
      { name: "description", content: "Your Arvo home dashboard: resume projects, review agent activity, and act on today's AI-prioritized focus." },
      { property: "og:title", content: "Home — Arvo AI Operating System" },
      { property: "og:description", content: "Resume projects, review agent activity, and act on today's AI-prioritized focus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomeScreen,
});
