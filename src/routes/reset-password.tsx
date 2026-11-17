import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Link2Off, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { evaluatePasswordStrength } from "./signup";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { consumeRecoveryFlow, isRecoveryFlowConsumed, readActiveRecoveryFlow, recoveryCredential, recoveryFlowId, setActiveRecoveryFlow } from "@/infrastructure/auth/recovery-flow";
import { AuthShell } from "@/shared/components/auth-shell";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

type ResetView = "verifying" | "form" | "expired" | "success";

export function validateResetPassword(password: string, confirmation?: string): string | null {
  const strength = evaluatePasswordStrength(password);
  if (!password) return "Enter a new password.";
  if (password.length < 8) return "Use at least 8 characters.";
  if (strength.score < 3) return "Choose a stronger password.";
  if (confirmation !== undefined && password !== confirmation) return "Passwords do not match.";
  return null;
}

function recoveryErrorPresent(): boolean {
  if (typeof window === "undefined") return false;
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return [query, hash].some((params) => params.has("error") || params.has("error_code") || params.has("error_description"));
}

function clearRecoveryParameters(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  ["access_token", "refresh_token", "code", "error", "error_code", "error_description", "type", "recovery"].forEach((key) => url.searchParams.delete(key));
  url.hash = "";
  window.history.replaceState(window.history.state, "", url.toString());
}

function mapPasswordError(message: string, code?: string): { kind: "expired" | "inline" | "toast"; message?: string } {
  const value = `${message} ${code ?? ""}`.toLowerCase();
  if (value.includes("same password") || value.includes("password should be different") || value.includes("previous password")) {
    return { kind: "inline", message: "Choose a password you haven't used before." };
  }
  if (value.includes("weak password") || value.includes("password is too weak") || value.includes("easy to guess")) {
    return { kind: "inline", message: "That password is too easy to guess. Try a longer one." };
  }
  if (value.includes("expired") || value.includes("invalid token") || value.includes("session") || value.includes("jwt")) {
    return { kind: "expired" };
  }
  return { kind: "toast" };
}

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): { recovery?: "consumed" } => ({ recovery: search.recovery === "consumed" ? "consumed" : undefined }),
  head: () => ({ meta: [{ title: "Reset password — ArVO" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { recovery } = Route.useSearch();
  const [view, setView] = useState<ResetView>("verifying");
  const [consumed, setConsumed] = useState(recovery === "consumed");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const successTimer = useRef<number | undefined>(undefined);
  const activeFlow = useRef<string | null>(null);
  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  useEffect(() => {
    let active = true;
    let settled = false;
    const auth = getSupabaseAuth();

    const finish = (next: ResetView) => {
      if (!active || settled) return;
      settled = true;
      setView(next);
    };

    if (recovery === "consumed") {
      finish("expired");
      return () => { active = false; };
    }

    if (recoveryErrorPresent()) {
      finish("expired");
      return () => { active = false; };
    }

    const authorize = (flowId: string | null, hasSession: boolean) => {
      if (!hasSession || !auth.isPasswordRecoverySession() || !flowId) return;
      if (isRecoveryFlowConsumed(flowId)) {
        setConsumed(true);
        finish("expired");
        return;
      }
      activeFlow.current = flowId;
      setActiveRecoveryFlow(flowId);
      finish("form");
    };

    const initialize = async () => {
      const params = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      hash.forEach((value, key) => { if (!params.has(key)) params.set(key, value); });
      const credential = recoveryCredential(params);
      const urlFlowId = credential ? await recoveryFlowId(credential) : null;
      const flowId = urlFlowId ?? readActiveRecoveryFlow();
      const unsubscribe = auth.subscribe((state) => authorize(flowId, Boolean(state.session)));
      const result = await auth.getSession();
      if (active && result.ok) authorize(flowId, Boolean(result.value));
      return unsubscribe;
    };

    let unsubscribe: (() => void) | undefined;
    void initialize().then((cleanup) => { unsubscribe = cleanup; }).catch(() => undefined);

    const verificationTimer = window.setTimeout(() => finish("expired"), 3000);
    return () => {
      active = false;
      unsubscribe?.();
      window.clearTimeout(verificationTimer);
    };
  }, [recovery]);

  useEffect(() => {
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }, [view]);

  useEffect(() => () => {
    if (successTimer.current !== undefined) window.clearTimeout(successTimer.current);
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const issue = validateResetPassword(password);
    if (issue) {
      setError(issue);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const auth = getSupabaseAuth();
      const session = await auth.getSession();
      if (!session.ok || !session.value || !auth.isPasswordRecoverySession() || !activeFlow.current || isRecoveryFlowConsumed(activeFlow.current)) {
        setConsumed(Boolean(activeFlow.current && isRecoveryFlowConsumed(activeFlow.current)));
        setView("expired");
        return;
      }
      const result = await auth.updatePassword(password);
      if (!result.ok) {
        const mapped = mapPasswordError(result.error.message, result.error.code);
        if (mapped.kind === "expired") {
          setView("expired");
        } else if (mapped.kind === "inline") {
          setError(mapped.message ?? "We couldn't update your password.");
        } else {
          toast.error("We couldn't update your password. Please try again.");
        }
        return;
      }
      consumeRecoveryFlow(activeFlow.current);
      setPassword("");
      clearRecoveryParameters();
      void auth.signOutLocal();
      setView("success");
      successTimer.current = window.setTimeout(() => navigate({ to: "/home" }), 1500);
    } catch {
      toast.error("We couldn't update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (view === "verifying") {
    return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title="Verifying your link..." subtitle="Please wait while we securely restore your password-reset session.">
      <div className="flex justify-center py-1" aria-live="polite"><Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Verifying your link" /></div>
    </AuthShell>;
  }

  if (view === "expired") {
    return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title={consumed ? "This password reset link has already been used" : "This link has expired"} subtitle={consumed ? "Request a new link if you need to reset your password again." : "Reset links can only be used once and expire after a short time. Request a new one to continue."}>
      <div className="motion-safe:animate-fade-up text-center">
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#F5B14C]/80 to-[#D98727] shadow-[0_0_30px_rgba(245,177,76,0.2)]" aria-hidden="true"><Link2Off className="h-8 w-8 text-white" /></div>
        <p className="sr-only" aria-live="polite">This password reset link has expired.</p>
        <Link to="/forgot-password" className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-sm font-medium text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Request a new link</Link>
        <Link to="/login" className="mt-3 inline-flex h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
      </div>
    </AuthShell>;
  }

  if (view === "success") {
    return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title="Password updated" subtitle="You're all set. Taking you to your workspace...">
      <div className="motion-safe:animate-fade-up text-center">
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#5CE1C6] to-[#3FC9AC] shadow-[0_0_30px_rgba(92,225,198,0.2)]" aria-hidden="true"><Check className="h-8 w-8 text-[#071016]" /></div>
        <Link to="/home" className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-sm font-medium text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Continue</Link>
      </div>
    </AuthShell>;
  }

  const level = password ? Math.min(4, Math.max(1, strength.score)) : 0;
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][level];
  const strengthColor = level === 1 ? "bg-[#F87171]" : level === 2 ? "bg-[#F5B14C]" : level === 3 ? "bg-primary" : "bg-[#5CE1C6]";
  const strengthTextColor = level === 1 ? "text-[#F87171]" : level === 2 ? "text-[#F5B14C]" : level === 3 ? "text-primary" : "text-[#5CE1C6]";

  return <AuthShell quiet brandLabel="ArVO" headingRef={headingRef} title="Set a new password" subtitle="Choose a strong password for your ArVO account.">
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      <div className="space-y-1">
        <Label htmlFor="new-password" className="text-[13px] font-medium text-white">New password</Label>
        <div className="relative"><Input id="new-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} autoComplete="new-password" autoFocus aria-invalid={Boolean(error)} aria-describedby={error ? "password-error" : "password-strength"} className="h-11 border-input bg-background/50 pr-10 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring" /><button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
        <div id="password-strength" aria-live="polite" className="space-y-1"><div className="flex gap-1.5" role="meter" aria-label={password ? `Password strength: ${strengthLabel}` : "Password strength: empty"} aria-valuemin={0} aria-valuemax={4} aria-valuenow={level}>{[0, 1, 2, 3].map((segment) => <span key={segment} className={`h-1 flex-1 rounded-sm ${segment < level ? strengthColor : "bg-muted/60"}`} />)}</div><div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{password ? strength.unmet.slice(0, 1).join(" ") || "Password meets the basic requirements." : "At least 8 characters"}</span>{password && <span className={`font-medium ${strengthTextColor}`}>{strengthLabel}</span>}</div></div>
        {error && <p id="password-error" className="flex items-center gap-1 text-[13px] text-[#F87171]" role="alert"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
      </div>
      <Button type="submit" disabled={loading || password.length < 8} className="h-11 w-full rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring">{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</> : "Update password"}</Button>
    </form>
  </AuthShell>;
}
