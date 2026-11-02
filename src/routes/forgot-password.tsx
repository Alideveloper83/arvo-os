import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { AuthShell } from "@/shared/components/auth-shell";
import { sleep } from "@/infrastructure/auth";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Demo password reset — Arvo" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr("Invalid email address"); return; }
    setErr(""); setLoading(true);
    await sleep(900);
    setLoading(false); setSent(true);
  };

  if (sent) {
    return (
      <AuthShell title="Demo reset simulation complete" subtitle="Local demo only. No email sent and no account password changed."
        footer={<Link to="/login" className="inline-flex items-center gap-1 text-foreground hover:underline"><ArrowLeft className="h-3 w-3" /> Back to sign in</Link>}>
        <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
            <MailCheck className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm">Local reset flow simulated.</p>
          <p className="mt-1 text-xs text-muted-foreground">No reset email was sent. No account password was changed.</p>
          <Button variant="outline" size="sm" className="mt-5 h-9" onClick={() => setSent(false)}>Try again</Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot password?" subtitle="Local demo: enter an email to simulate the reset flow. No email will be sent and no account password will change."
      footer={<Link to="/login" className="inline-flex items-center gap-1 text-foreground hover:underline"><ArrowLeft className="h-3 w-3" /> Back to sign in</Link>}>
      <form onSubmit={submit} className="space-y-3.5" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="h-10" />
          {err && <p className="text-[11px] text-destructive">{err}</p>}
        </div>
        <Button type="submit" disabled={loading} className="w-full h-10 gap-2">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Simulating reset…</> : "Simulate reset"}
        </Button>
      </form>
    </AuthShell>
  );
}
