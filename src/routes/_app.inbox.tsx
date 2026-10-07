import { createFileRoute } from "@tanstack/react-router";
import { InboxScreen } from "@/domains/inbox";

export const Route = createFileRoute("/_app/inbox")({
  head: () => ({ meta: [{ title: "Inbox — Arvo" }] }),
  component: InboxScreen,
});
