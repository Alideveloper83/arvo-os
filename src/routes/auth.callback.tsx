import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { AuthShell } from "@/shared/components/auth-shell";
import { Button } from "@/shared/ui/button";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "Authentication callback — Arvo" }] }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Completing authentication…");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const providerError = params.get("error_description") || params.get("error");
    const destination = safeAuthDestination(params.get("next"));
    if (providerError) {
      setError(providerError);
      setMessage("");
      return;
    }

    void (async () => {
      try {
        const result = await getSupabaseAuth().getSession();
        if (!result.ok) {
          setError(result.error.message);
          setMessage("");
          return;
        }
        if (!result.value) {
          setError("No authenticated session was returned by Supabase.");
          setMessage("");
          return;
        }
        navigate({ to: destination });
      } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Authentication could not be completed.");
      setMessage("");
      }
    })();
  }, [navigate]);

  return (
    <AuthShell title={error ? "Authentication could not be completed" : "Signing you in"} subtitle={message}>
      {error ? (
        <div className="space-y-4" role="alert">
          <p className="text-sm text-destructive">{error}</p>
          <div className="flex gap-2">
            <Button onClick={() => navigate({ to: "/login" })}>Back to sign in</Button>
            <Link to="/verify-email" className="inline-flex h-10 items-center rounded-md border px-4 text-sm">Verification help</Link>
          </div>
        </div>
      ) : <p className="text-sm text-muted-foreground">Please wait while Supabase confirms the session.</p>}
    </AuthShell>
  );
}
