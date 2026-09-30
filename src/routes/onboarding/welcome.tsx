import { createFileRoute } from "@tanstack/react-router";
import { WelcomeScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/welcome")({
  head: () => ({ meta: [
    { title: "Welcome — Arvo Onboarding" },
    { name: "description", content: "Set up a focused Arvo workspace for your work." },
    { property: "og:title", content: "Welcome — Arvo Onboarding" },
    { property: "og:description", content: "Set up a focused Arvo workspace for your work." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WelcomeScreen,
});