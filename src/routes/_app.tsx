import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/app/layouts";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { isSupabaseConfigurationError } from "@/infrastructure/auth/supabase-config";
import { ensureAccountProfile, readAccountProfile } from "@/domains/profile";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    // TanStack Start also evaluates beforeLoad during SSR. Supabase's browser
    // client cannot read the persisted localStorage session on the server, so
    // an SSR check would incorrectly turn a valid browser session into a
    // redirect to /login. AuthSessionProvider performs the authoritative
    // client-side restoration before protected content is rendered.
    if (typeof window === "undefined") return;
    const result = await getSupabaseAuth().getSession();
    if (!result.ok && isSupabaseConfigurationError(result.error)) return;
    if (!result.ok || !result.value) {
      throw redirect({
        to: "/login",
        search: { next: safeAuthDestination(location.href) },
      });
    }
    if (!result.value.identity.emailVerified && location.pathname !== "/verify-email") {
      throw redirect({ to: "/verify-email", search: { next: safeAuthDestination(location.href) } });
    }
    const profile = await readAccountProfile();
    if (profile.ok && profile.value && profile.value.onboardingStatus === "incomplete") {
      throw redirect({ to: "/onboarding/welcome" });
    }
    if (profile.ok && !profile.value) {
      const created = await ensureAccountProfile({ fullName: result.value.identity.displayName });
      if (created.ok && created.value.onboardingStatus === "incomplete") throw redirect({ to: "/onboarding/welcome" });
    }
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
