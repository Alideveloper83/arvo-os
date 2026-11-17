import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/shared/components/auth-shell";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { VerifyIcon } from "./-verify-icon";

const COOLDOWN_KEY = "arvo:forgot-password-cooldown-until:v1";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const Route = createFileRoute("/forgot-password")({
  validateSearch: (search: Record<string, unknown>): { email?: string } => ({ email: typeof search.email === "string" ? search.email : undefined }),
  head: () => ({ meta: [{ title: "Reset password — ArVO" }] }),
  component: ForgotPage,
});

function readCooldownUntil(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const value = Number(window.sessionStorage.getItem(COOLDOWN_KEY));
    return Number.isFinite(value) && value > Date.now() ? value : null;
  } catch {
    return null;
  }
}

function writeCooldownUntil(value: number): void {
  try { window.sessionStorage.setItem(COOLDOWN_KEY, String(value)); } catch { /* unavailable storage is harmless */ }
}

function providerDestination(email: string): string | null {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (domain === "gmail.com") return "https://mail.google.com";
  if (["outlook.com", "hotmail.com", "live.com"].includes(domain)) return "https://outlook.live.com/mail";
  if (domain === "yahoo.com") return "https://mail.yahoo.com";
  if (domain === "icloud.com") return "https://www.icloud.com/mail";
  return null;
}

function openEmailApp(email: string): void {
  const destination = providerDestination(email);
  if (destination) {
    window.open(destination, "_blank", "noopener,noreferrer");
  } else {
    window.location.href = `mailto:${encodeURIComponent(email)}`;
  }
}

function friendlyError(message: string, status?: number, code?: string): string {
  const value = `${message} ${code ?? ""}`.toLowerCase();
  return status === 429 || value.includes("rate") || value.includes("too many")
    ? "Too many attempts. Please wait a moment."
    : "We couldn't send the reset link. Please try again.";
}

function ForgotPage() {
  const { email: queryEmail } = Route.useSearch();
  const [email, setEmail] = useState(queryEmail ?? "");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(readCooldownUntil);
  const [now, setNow] = useState(() => Date.now());
  const confirmationHeadingRef = useRef<HTMLHeadingElement>(null);
  const cooldownSeconds = cooldownUntil ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000)) : 0;
  const validEmail = useMemo(() => EMAIL_PATTERN.test(email.trim()), [email]);

  useEffect(() => {
    if (queryEmail) setEmail(queryEmail);
  }, [queryEmail]);

  useEffect(() => {
    if (!cooldownUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  useEffect(() => {
    if (!cooldownUntil || cooldownUntil > now) return;
    setCooldownUntil(null);
    try { window.sessionStorage.removeItem(COOLDOWN_KEY); } catch { /* unavailable storage is harmless */ }
  }, [cooldownUntil, now]);

  useEffect(() => {
    if (!sent) return;
    window.requestAnimationFrame(() => confirmationHeadingRef.current?.focus());
  }, [sent]);

  const resetLink = typeof window === "undefined" ? "/reset-password" : `${window.location.origin}/reset-password`;

  const sendResetLink = async () => {
    if (!validEmail || loading) {
      setError("Enter a valid email address");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await getSupabaseAuth().requestPasswordReset(email.trim(), resetLink);
      if (!result.ok) {
        setError(friendlyError(result.error.message, result.error.status, result.error.code));
        return;
      }
      const until = Date.now() + 60_000;
      writeCooldownUntil(until);
      setCooldownUntil(until);
      setNow(Date.now());
      setSent(true);
    } catch (reason: unknown) {
      toast.error(reason instanceof Error ? reason.message : "Authentication is not configured.");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!validEmail || cooldownSeconds > 0 || loading) return;
    setLoading(true);
    try {
      const result = await getSupabaseAuth().requestPasswordReset(email.trim(), resetLink);
      if (!result.ok) {
        toast.error(friendlyError(result.error.message, result.error.status, result.error.code));
        return;
      }
      const until = Date.now() + 60_000;
      writeCooldownUntil(until);
      setCooldownUntil(until);
      setNow(Date.now());
      toast.success("Reset link sent");
    } catch (reason: unknown) {
      toast.error(reason instanceof Error ? reason.message : "We couldn't send the reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      quiet
      brandLabel="ArVO"
      centerHeader={sent}
      headingRef={sent ? confirmationHeadingRef : undefined}
      title={sent ? "Check your inbox" : "Forgot your password?"}
      subtitle={sent ? undefined : "Enter your email and we'll send you a link to reset your password."}
    >
      {sent ? <div className="motion-safe:animate-fade-up text-center" aria-live="polite">
        <VerifyIcon />
        <p className="mx-auto mt-5 max-w-[300px] text-sm leading-relaxed text-muted-foreground">If an account exists for <span className="break-all font-semibold text-primary">{email}</span>, we've sent a link to reset your password.</p>
        <Button type="button" onClick={() => openEmailApp(email)} className="mt-6 h-11 w-full rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring">Open email app</Button>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">Didn't get it? <button type="button" onClick={() => void resend()} disabled={loading || cooldownSeconds > 0} className="font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60">{loading ? <><Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />Sending...</> : cooldownSeconds > 0 ? `Resend in 0:${String(cooldownSeconds).padStart(2, "0")}` : "Resend link"}</button></p>
        <div className="mt-6 border-t border-border pt-5"><Link to="/login" className="inline-flex h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link></div>
        <button type="button" onClick={() => { setSent(false); setError(""); }} className="mt-4 text-[13px] text-muted-foreground hover:text-primary hover:underline">Use a different email</button>
      </div> : <form onSubmit={(event) => { event.preventDefault(); void sendResetLink(); }} className="space-y-4" noValidate>
        <div className="space-y-1.5"><Label htmlFor="email" className="text-[13px] font-medium text-white">Email</Label><Input id="email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="you@company.com" autoComplete="email" autoFocus aria-invalid={Boolean(error)} aria-describedby={error ? "email-error" : undefined} className="h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring" />{error && <p id="email-error" className="flex items-center gap-1 text-[13px] text-[#F87171]" aria-live="polite"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}</div>
        <Button type="submit" disabled={loading} className="h-11 w-full gap-2 rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring">{loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</> : "Send reset link"}</Button>
        <Link to="/login" className="mx-auto flex h-11 items-center justify-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
      </form>}
    </AuthShell>
  );
}
