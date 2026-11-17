import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/shared/components/legal-document";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — Arvo" }, { name: "description", content: "Draft Arvo Privacy Policy pending legal review." }] }),
  component: () => <LegalDocument kind="privacy" />,
});
