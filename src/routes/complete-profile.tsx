import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/shared/components/auth-shell";
import { AuthSubmitButton } from "@/shared/components/auth/AuthSubmitButton";
import { AuthTextField } from "@/shared/components/auth/AuthTextField";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { providerErrorMessage, safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { clearSignupIntent, readSignupIntent } from "@/infrastructure/auth/signup-intent";
import { initializeSignupProfile } from "@/domains/profile";
import { toast } from "sonner";

export const Route = createFileRoute("/complete-profile")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({ next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home") }),
  beforeLoad: async ({ search }) => {
    const session = await getSupabaseAuth().getSession();
    if (!session.ok || !session.value) throw redirect({ to: "/login", search: { next: safeAuthDestination(search.next ?? "/home") } });
  },
  head: () => ({ meta: [{ title: "Complete your profile — ArVO" }] }),
  component: CompleteProfilePage,
});

function CompleteProfilePage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const fullName = name.trim();
    if (!fullName) { setError("Enter your full name"); return; }
    if (loading) return;
    const intent = readSignupIntent();
    if (!intent.ok || (intent.value.method !== "google" && intent.value.method !== "github")) {
      setError("This signup session is no longer available. Return to signup and try again.");
      return;
    }
    setLoading(true);
    try {
      const profile = await initializeSignupProfile({
        fullName,
        signupProvider: intent.value.method,
        termsVersion: intent.value.termsVersion,
        privacyPolicyVersion: intent.value.privacyVersion,
        legalAcceptedAt: intent.value.acceptedAt,
      });
      if (!profile.ok) { setError(providerErrorMessage(profile.error.message)); return; }
      clearSignupIntent();
      navigate({ to: profile.value.onboardingStatus === "incomplete" ? "/onboarding/welcome" : (next ?? "/home") as "/home" });
    } catch (reason: unknown) {
      toast.error(reason instanceof Error ? reason.message : "Profile setup could not be completed.");
    } finally {
      setLoading(false);
    }
  };

  return <AuthShell quiet brandLabel="ArVO" title="Complete your profile" subtitle="Your sign-in provider did not share a name. Add one to continue.">
    <form className="space-y-4" onSubmit={submit} noValidate>
      <AuthTextField id="full-name" label="Full name" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} autoComplete="name" autoFocus placeholder="How should we call you?" error={error} errorId="full-name-error" className="border-input bg-background/50" />
      <AuthSubmitButton loading={loading} loadingLabel="Saving..." variant="default">Continue <ArrowRight className="h-4 w-4" /></AuthSubmitButton>
    </form>
  </AuthShell>;
}
