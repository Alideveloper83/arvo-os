import { createFileRoute } from "@tanstack/react-router";
import { RoleScreen } from "@/domains/onboarding";

export const Route = createFileRoute("/onboarding/role")({
  head: () => ({ meta: [
    { title: "Choose your roles — Arvo Onboarding" },
    { name: "description", content: "Choose the roles that describe your work in Arvo." },
    { property: "og:title", content: "Choose your roles — Arvo Onboarding" },
    { property: "og:description", content: "Choose the roles that describe your work in Arvo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: RoleScreen,
});