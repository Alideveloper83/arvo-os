import { createFileRoute, redirect } from "@tanstack/react-router";
import { OnboardingFrame } from "@/domains/onboarding";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { ensureAccountProfile, readAccountProfile } from "@/domains/profile";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async ({ location }) => {
    const session = await getSupabaseAuth().getSession();
    if (!session.ok || !session.value) throw redirect({ to: "/login", search: { next: location.href } });
    if (!session.value.identity.emailVerified) throw redirect({ to: "/verify-email" });
    let profile = await readAccountProfile();
    if (profile.ok && !profile.value) profile = await ensureAccountProfile({ fullName: session.value.identity.displayName });
    if (profile.ok && profile.value?.onboardingStatus === "completed") throw redirect({ to: "/home" });
    if (location.pathname === "/onboarding") throw redirect({ to: "/onboarding/welcome" });
  },
  head: () => ({ meta: [
    { title: "Set up Arvo — Arvo" },
    { name: "description", content: "Set up your Arvo project around the way you work." },
    { property: "og:title", content: "Set up Arvo — Arvo" },
    { property: "og:description", content: "Set up your Arvo project around the way you work." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OnboardingFrame,
});
