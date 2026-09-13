import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { AuthShell } from "@/shared/components/auth-shell";
import { auth, sleep } from "@/infrastructure/auth";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, Mail, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "Verify email — Arvo" }] }),
  component: VerifyPage,
});

function VerifyPage() {
  const navigate = useNavigate();
  const user = typeof window !== "undefined" ? auth.get() : null;
  const [status, setStatus] = useState<"pending" | "verifying" | "verified">(user?.verified ? "verified" : "pending");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    setCooldown(30);
    toast.success("Verification email sent", { description: "Check your inbox." });
  };

  const simulateVerify = async () => {
    setStatus("verifying");
    await sleep(1200);
    if (user) auth.set({ ...user, verified: true });
    setStatus("verified");
    toast.success("Email verified");
  };

  return (
    <AuthShell
      title={status === "verified" ? "Email verified" : "Verify your email"}
      subtitle={status === "verified" ? "You're all set. Let's finish setting up Arvo." : `We sent a verification link to ${user?.email ?? "your inbox"}.`}
      footer={<Link to="/login" className="text-foreground hover:underline">Back to sign in</Link>}
    >
      {status === "verified" ? (
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm">You're verified.</p>
          <Button className="mt-5 h-10 w-full gap-2" onClick={() => navigate({ to: "/onboarding/welcome" })}>
            Continue to onboarding <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            {status === "verifying" ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mail className="h-6 w-6" />}
          </div>
          <p className="mt-4 text-sm">
            {status === "verifying" ? "Verifying…" : "Click the link in your email to verify your account."}
          </p>
          <div className="mt-5 grid gap-2">
            <Button size="sm" className="h-9" onClick={simulateVerify} disabled={status === "verifying"}>
              I clicked the link
            </Button>
            <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={resend} disabled={cooldown > 0}>
              <RefreshCw className="h-3.5 w-3.5" /> {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend verification email"}
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
