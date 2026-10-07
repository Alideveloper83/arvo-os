import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/builder_/$id")({
  beforeLoad: ({ params }) => { throw redirect({ to: "/forge/$id", params }); },
});
