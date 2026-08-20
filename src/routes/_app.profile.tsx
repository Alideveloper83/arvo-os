import { createFileRoute } from "@tanstack/react-router";
import { ProfileScreen } from "@/domains/profile";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Arvo" },
      { property: "og:title", content: "Profile — Arvo" },
      { property: "og:description", content: "Your Arvo operator identity." },
    ],
  }),
  component: ProfileScreen,
});
