import { createFileRoute } from "@tanstack/react-router";
import { NotificationsScreen } from "@/domains/notifications";

export const Route = createFileRoute("/_app/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Arvo" }] }),
  component: NotificationsScreen,
});
