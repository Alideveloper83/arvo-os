import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/shared/components/legal-document";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Service — Arvo" }, { name: "description", content: "Draft Arvo Terms of Service pending legal review." }] }),
  component: () => <LegalDocument kind="terms" />,
});
