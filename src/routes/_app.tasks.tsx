import { createFileRoute } from "@tanstack/react-router";
import { TasksScreen } from "@/domains/tasks";

export const Route = createFileRoute("/_app/tasks")({
  head: () => ({ meta: [{ title: "Tasks — Arvo" }] }),
  component: TasksScreen,
});
