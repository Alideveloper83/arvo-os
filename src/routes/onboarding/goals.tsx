import { createFileRoute } from "@tanstack/react-router";
import { GoalsScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/goals")({
  head: () => ({ meta: [
    { title: "Choose your goals — Arvo Onboarding" },
    { name: "description", content: "Choose the goals you want Arvo to help you make progress on." },
    { property: "og:title", content: "Choose your goals — Arvo Onboarding" },
    { property: "og:description", content: "Choose the goals you want Arvo to help you make progress on." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: GoalsScreen,
});