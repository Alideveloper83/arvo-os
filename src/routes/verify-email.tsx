import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { AuthShell } from "@/shared/components/auth-shell";
import { auth, sleep } from "@/infrastructure/auth";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, Mail, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "Demo verification — Arvo" }] }),
  component: VerifyPage,
});

function VerifyPage() {
  const navigate = useNavigate();
  const user = typeof window !== "undefined" ? auth.get() : null;
  const [status, setStatus] = useState<"pending" | "verifying" | "verified">(user?.verified ? "verified" : "pending");

  const simulateVerify = async () => {
    setStatus("verifying");
    await sleep(1200);
    if (user) auth.set({ ...user, verified: true });
    setStatus("verified");
    toast.success("Demo verification simulated", { description: "No email sent. This is a local demo, not real email verification." });
  };

  return (
    <AuthShell
      title={status === "verified" ? "Demo verification complete" : "Demo verification"}
      subtitle={status === "verified" ? "Local demo only. No email sent; verification was simulated. Continue to set up Arvo." : "Local demo only. No email sent; simulate verification to continue."}
      footer={<Link to="/login" className="text-foreground hover:underline">Back to sign in</Link>}
    >
      {status === "verified" ? (
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm">Local demo verification simulated.</p>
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
            {status === "verifying" ? "Simulating demo verification…" : "Simulate verification to continue this local demo."}
          </p>
          <div className="mt-5 grid gap-2">
            <Button size="sm" className="h-9" onClick={simulateVerify} disabled={status === "verifying"}>
              Simulate verification
            </Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 gap-1.5 whitespace-normal" disabled>
              <RefreshCw className="h-3.5 w-3.5 shrink-0" /> <span>Resend verification email — unavailable</span>
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
