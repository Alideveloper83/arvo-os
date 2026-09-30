import { createFileRoute } from "@tanstack/react-router";
import { AiSetupScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/ai-setup")({
  head: () => ({ meta: [
    { title: "Choose your AI preference — Arvo Onboarding" },
    { name: "description", content: "Set Arvo's default balance of speed and depth." },
    { property: "og:title", content: "Choose your AI preference — Arvo Onboarding" },
    { property: "og:description", content: "Set Arvo's default balance of speed and depth." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AiSetupScreen,
});