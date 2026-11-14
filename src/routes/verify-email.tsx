import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { AuthShell } from "@/shared/components/auth-shell";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl, providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, Mail, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "Verify email — Arvo" }] }),
  component: VerifyPage,
});

function VerifyPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"pending" | "sending" | "verified" | "error">("pending");
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const result = await getSupabaseAuth().getSession();
        if (result.ok && result.value?.identity.emailVerified) setStatus("verified");
        if (!result.ok) setError(providerErrorMessage(result.error.message));
      } catch (reason: unknown) {
        setError(reason instanceof Error ? reason.message : "Authentication is not configured.");
      }
    })();
  }, []);

  const resend = async () => {
    if (!email.trim()) { setError("Enter the email address used to sign up."); return; }
    setError("");
    setStatus("sending");
    let result;
    try {
      result = await getSupabaseAuth().resendVerification(email.trim(), authCallbackUrl("/verify-email"));
    } catch (reason: unknown) {
      setStatus("error");
      setError(reason instanceof Error ? reason.message : "Authentication is not configured.");
      return;
    }
    if (!result.ok) {
      setStatus("error");
      setError(providerErrorMessage(result.error.message));
      return;
    }
    setStatus("pending");
    toast.success("Verification email requested");
  };

  return (
    <AuthShell
      title={status === "verified" ? "Email verified" : "Verify your email"}
      subtitle={status === "verified" ? "Supabase reports that your email is verified." : "Check your inbox for the verification link from Supabase."}
      footer={<Link to="/login" className="text-foreground hover:underline">Back to sign in</Link>}
    >
      {status === "verified" ? (
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
            <p className="mt-4 text-sm">Your email address is verified.</p>
          <Button className="mt-5 h-10 w-full gap-2" onClick={() => navigate({ to: "/onboarding/welcome" })}>
            Continue to onboarding <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            {status === "sending" ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mail className="h-6 w-6" />}
          </div>
          <p className="mt-4 text-sm">Verification remains pending until Supabase confirms the link.</p>
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className="mt-4 h-10" aria-label="Email address" />
          {error && <p className="mt-2 text-[11px] text-destructive" role="alert">{error}</p>}
          <div className="mt-5 grid gap-2">
            <Button size="sm" className="h-9" onClick={() => void resend()} disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Resend verification email"}
            </Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 gap-1.5 whitespace-normal" onClick={() => navigate({ to: "/login" })}>
              <RefreshCw className="h-3.5 w-3.5 shrink-0" /> <span>Back to sign in</span>
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
