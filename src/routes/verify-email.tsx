import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { postAuthDestination } from "@/domains/profile";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl, safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { XosLogo } from "@/shared/components/xos-logo";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { VerifyIcon } from "./-verify-icon";

const COOLDOWN_KEY = "arvo:verify-email-cooldown-until:v1";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>): { email?: string; next?: string } => ({
    email:
      typeof search.email === "string" && EMAIL_PATTERN.test(search.email.trim())
        ? search.email.trim()
        : undefined,
    next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home"),
  }),
  head: () => ({ meta: [{ title: "Verify email — Arvo" }] }),
  component: VerifyPage,
});

function providerDestination(email: string): string | null {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return null;
  if (domain === "gmail.com") return "https://mail.google.com";
  if (["outlook.com", "hotmail.com", "live.com"].includes(domain))
    return "https://outlook.live.com/mail";
  if (domain === "yahoo.com") return "https://mail.yahoo.com";
  if (domain === "icloud.com") return "https://www.icloud.com/mail";
  return null;
}

function friendlyResendError(message: string, status?: number, code?: string): string {
  const value = `${message} ${code ?? ""}`.toLowerCase();
  return status === 429 || value.includes("rate") || value.includes("too many")
    ? "Too many attempts. Please wait a moment."
    : "We couldn't resend the verification email. Please try again.";
}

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
  try {
    window.sessionStorage.setItem(COOLDOWN_KEY, String(value));
  } catch {
    /* unavailable storage does not block resend */
  }
}

function VerifyPage() {
  const navigate = useNavigate();
  const { email: queryEmail, next } = Route.useSearch();
  const [email, setEmail] = useState(queryEmail ?? "");
  const [status, setStatus] = useState<"pending" | "sending" | "verified">("pending");
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(readCooldownUntil);
  const [now, setNow] = useState(() => Date.now());
  const redirectStarted = useRef(false);
  const pendingEmail = useMemo(() => (queryEmail ?? email).trim(), [email, queryEmail]);
  const cooldownSeconds = cooldownUntil ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000)) : 0;
  const canOpenMail = EMAIL_PATTERN.test(pendingEmail);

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
    try {
      window.sessionStorage.removeItem(COOLDOWN_KEY);
    } catch {
      /* unavailable storage is harmless */
    }
  }, [cooldownUntil, now]);

  useEffect(() => {
    let active = true;
    let redirectTimer: number | undefined;
    const auth = getSupabaseAuth();

    const continueAfterVerification = async () => {
      if (!active || redirectStarted.current) return;
      redirectStarted.current = true;
      setStatus("verified");
      redirectTimer = window.setTimeout(async () => {
        if (!active) return;
        const session = await auth.getSession();
        if (!active || !session.ok || !session.value) return;
        const destination = await postAuthDestination(next, session.value.identity.displayName);
        if (!active) return;
        navigate({ to: destination as "/home" });
      }, 1200);
    };

    const inspectSession = async () => {
      const result = await auth.getSession();
      if (!active || !result.ok || !result.value?.identity.emailVerified) return;
      if (
        !pendingEmail ||
        !result.value.identity.email ||
        result.value.identity.email.toLowerCase() !== pendingEmail.toLowerCase()
      )
        return;
      await continueAfterVerification();
    };

    const unsubscribe = auth.subscribe((state) => {
      if (
        pendingEmail &&
        state.session?.identity.emailVerified &&
        state.session.identity.email?.toLowerCase() === pendingEmail.toLowerCase()
      ) {
        void continueAfterVerification();
      }
    });
    const onFocus = () => {
      void inspectSession();
    };
    window.addEventListener("focus", onFocus);
    void inspectSession();
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", onFocus);
      if (redirectTimer !== undefined) window.clearTimeout(redirectTimer);
    };
  }, [navigate, next, pendingEmail]);

  const openEmail = () => {
    if (!canOpenMail) return;
    const destination = providerDestination(pendingEmail);
    if (destination) {
      window.open(destination, "_blank", "noopener,noreferrer");
      return;
    }
    window.location.href = `mailto:${encodeURIComponent(pendingEmail)}`;
  };

  const resend = async () => {
    if (!canOpenMail || cooldownSeconds > 0 || status === "sending") {
      if (!canOpenMail)
        toast.error("Enter a valid email address to resend the verification email.");
      return;
    }
    setStatus("sending");
    const result = await getSupabaseAuth().resendVerification(
      pendingEmail,
      authCallbackUrl("/verify-email"),
    );
    if (!result.ok) {
      setStatus("pending");
      toast.error(
        friendlyResendError(result.error.message, result.error.status, result.error.code),
      );
      return;
    }
    const until = Date.now() + 60_000;
    writeCooldownUntil(until);
    setCooldownUntil(until);
    setNow(Date.now());
    setStatus("pending");
    toast.success("Verification email sent");
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-[#07080D] px-4 py-8 text-foreground sm:px-6">
      <div
        className="pointer-events-none absolute -left-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-[#8B7CFF]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-24 h-[400px] w-[400px] rounded-full bg-[#5CE1C6]/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-[400px] motion-safe:animate-fade-up">
        <div className="mb-6 flex justify-center">
          <div className="rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2 shadow-glow">
            <Link to="/">
              <XosLogo />
            </Link>
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#0E1118]/[0.85] p-8 shadow-[0_0_60px_rgba(139,124,255,0.15)] backdrop-blur-xl">
          <div className="text-center">
            {status === "verified" ? <VerifyIcon success /> : <VerifyIcon />}
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
              {status === "verified" ? "Email verified" : "Check your inbox"}
            </h1>
            {status === "verified" ? (
              <p className="mx-auto mt-2 max-w-[280px] text-sm text-success">
                Your email is verified. Taking you to Arvo…
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted-foreground">We sent a verification link to</p>
                {queryEmail ? (
                  <p className="mt-1 break-all text-sm font-semibold text-primary">{queryEmail}</p>
                ) : (
                  <div className="relative mt-3">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@company.com"
                      aria-label="Signup email address"
                      className="h-11 border-input bg-background/50 pl-9 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                )}
                <p className="mx-auto mt-3 max-w-[280px] text-sm text-muted-foreground">
                  Click the link in the email to activate your account.
                </p>
                <Button
                  type="button"
                  onClick={openEmail}
                  disabled={!canOpenMail}
                  className="mt-6 h-11 w-full rounded-[10px] shadow-glow"
                >
                  Open email app
                </Button>
                <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
                  Didn't get it yet?{" "}
                  <button
                    type="button"
                    onClick={() => void resend()}
                    disabled={!canOpenMail || status === "sending" || cooldownSeconds > 0}
                    className="font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {status === "sending" ? (
                      <>
                        <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                        Sending…
                      </>
                    ) : cooldownSeconds > 0 ? (
                      `Resend in 0:${String(cooldownSeconds).padStart(2, "0")}`
                    ) : (
                      "Resend email"
                    )}
                  </button>
                </p>
              </>
            )}
            <div className="mt-6 border-t border-border pt-5">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
