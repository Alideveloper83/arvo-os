import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/app/layouts";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    // TanStack Start also evaluates beforeLoad during SSR. Supabase's browser
    // client cannot read the persisted localStorage session on the server, so
    // an SSR check would incorrectly turn a valid browser session into a
    // redirect to /login. AuthSessionProvider performs the authoritative
    // client-side restoration before protected content is rendered.
    if (typeof window === "undefined") return;
    const result = await getSupabaseAuth().getSession();
    if (!result.ok || !result.value) {
      throw redirect({
        to: "/login",
        search: { next: safeAuthDestination(location.href) },
      });
    }
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
