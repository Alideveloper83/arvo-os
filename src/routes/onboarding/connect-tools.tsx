import { createFileRoute } from "@tanstack/react-router";
import { ConnectToolsScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/connect-tools")({
  head: () => ({ meta: [
    { title: "Choose your tools — Arvo Onboarding" },
    { name: "description", content: "Select the tools you use; connections can be set up later." },
    { property: "og:title", content: "Choose your tools — Arvo Onboarding" },
    { property: "og:description", content: "Select the tools you use; connections can be set up later." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ConnectToolsScreen,
});