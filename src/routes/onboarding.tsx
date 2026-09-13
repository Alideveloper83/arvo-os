import { createFileRoute } from "@tanstack/react-router";
import { OnboardingFrame } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [
    { title: "Set up Arvo — Arvo" },
    { name: "description", content: "Set up your Arvo workspace around the way you work." },
    { property: "og:title", content: "Set up Arvo — Arvo" },
    { property: "og:description", content: "Set up your Arvo workspace around the way you work." },
  ] }),
  component: OnboardingFrame,
});
