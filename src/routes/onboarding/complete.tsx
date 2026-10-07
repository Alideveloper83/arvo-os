import { createFileRoute } from "@tanstack/react-router";
import { OnboardingCompleteScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/complete")({
  head: () => ({ meta: [
    { title: "Your Arvo project is ready" },
    { name: "description", content: "Finish setting up your Arvo project and head to Home." },
    { property: "og:title", content: "Your Arvo project is ready" },
    { property: "og:description", content: "Finish setting up your Arvo project and head to Home." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OnboardingCompleteScreen,
});
