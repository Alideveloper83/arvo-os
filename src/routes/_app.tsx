import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/app/layouts";

export const Route = createFileRoute("/_app")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
