import { createFileRoute, redirect } from "@tanstack/react-router";
import { OnboardingFrame } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: ({ location }) => {
    if (location.pathname === "/onboarding") throw redirect({ to: "/onboarding/welcome" });
  },
  head: () => ({ meta: [
    { title: "Set up Arvo — Arvo" },
    { name: "description", content: "Set up your Arvo project around the way you work." },
    { property: "og:title", content: "Set up Arvo — Arvo" },
    { property: "og:description", content: "Set up your Arvo project around the way you work." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OnboardingFrame,
});
