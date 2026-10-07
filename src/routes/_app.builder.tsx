import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/builder")({
  beforeLoad: () => { throw redirect({ to: "/forge" }); },
});
