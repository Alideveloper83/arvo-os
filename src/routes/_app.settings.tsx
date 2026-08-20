import { createFileRoute } from "@tanstack/react-router";
import { SettingsScreen } from "@/domains/settings";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Arvo" },
      { property: "og:title", content: "Settings — Arvo" },
      { property: "og:description", content: "Tune Arvo to your workflow." },
    ],
  }),
  component: SettingsScreen,
});
