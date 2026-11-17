import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, Loader2 } from "lucide-react";
import { getSupabaseAuth, getSupabaseClient } from "@/infrastructure/auth";
import { recoveryCredential, recoveryFlowId, setActiveRecoveryFlow } from "@/infrastructure/auth/recovery-flow";
import { clearSignupIntent, readSignupIntent } from "@/infrastructure/auth/signup-intent";
import { initializeSignupProfile } from "@/domains/profile";
import { AuthShell } from "@/shared/components/auth-shell";

type CallbackView = "signing-in" | "success" | "error";

const CALLBACK_KEYS = ["access_token", "refresh_token", "code", "error", "error_code", "error_description", "type", "flow"];
const DEFAULT_DESTINATION = "/home";

export function safeCallbackDestination(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /^[a-z][a-z\d+.-]*:/i.test(value)) {
    return DEFAULT_DESTINATION;
  }
  return value;
}

export function callbackDestination(params: URLSearchParams): { destination: string; retryNext: string; recovery: boolean } {
  const retryNext = safeCallbackDestination(params.get("next"));
  const recovery = params.get("type") === "recovery";
  return { destination: recovery ? "/reset-password" : retryNext, retryNext, recovery };
}

export function callbackErrorMessage(params: URLSearchParams): string | null {
  if (!params.has("error") && !params.has("error_code") && !params.has("error_description")) return null;
  const value = [params.get("error"), params.get("error_code"), params.get("error_description")].filter(Boolean).join(" ").toLowerCase();
  if (value.includes("access_denied") || value.includes("access denied") || value.includes("cancel")) return "Sign-in was cancelled. You can try again.";
  if (value.includes("otp_expired") || value.includes("expired") || value.includes("already used") || value.includes("invalid token") || value.includes("used")) return "This link has expired or was already used.";
  if (value.includes("not confirmed") || value.includes("unconfirmed") || value.includes("email_not_confirmed")) return "We couldn't verify your email with that provider.";
  return "Something went wrong while signing you in.";
}

function callbackParams(): URLSearchParams {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  hash.forEach((value, key) => { if (!params.has(key)) params.set(key, value); });
  return params;
}

function cleanCallbackUrl(retryNext: string): void {
  const url = new URL(window.location.href);
  CALLBACK_KEYS.forEach((key) => url.searchParams.delete(key));
  url.hash = "";
  if (retryNext !== DEFAULT_DESTINATION) url.searchParams.set("next", retryNext);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
}

export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "Authentication — ArVO" }] }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<CallbackView>("signing-in");
  const [error, setError] = useState("");
  const [retryNext, setRetryNext] = useState("/home");
  const processing = useRef(false);
  const lifecycle = useRef({ generation: 0, mounted: false });
  const redirectTimer = useRef<number | undefined>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }, [view]);

  useEffect(() => {
    if (processing.current) return;
    processing.current = true;
    const generation = ++lifecycle.current.generation;
    lifecycle.current.mounted = true;
    const mounted = () => lifecycle.current.mounted;
    let completed = false;
    let completionStarted = false;
    const params = callbackParams();
    const callback = callbackDestination(params);
    const { destination, recovery } = callback;
    setRetryNext(callback.retryNext);
    const immediateError = callbackErrorMessage(params);
    const auth = getSupabaseAuth();
    const hasCode = Boolean(params.get("code"));

    const establishRecoveryFlow = async () => {
      if (!recovery) return true;
      const credential = recoveryCredential(params);
      if (!credential) return false;
      setActiveRecoveryFlow(await recoveryFlowId(credential));
      return true;
    };

    const fail = (message: string) => {
      if (!mounted() || completed) return;
      completed = true;
      setError(message);
      setView("error");
    };

    const complete = async () => {
      if (!mounted() || completed || completionStarted) return;
      completionStarted = true;
      const storedIntent = readSignupIntent();
      let target = destination;
      if (!recovery && (storedIntent.ok || params.get("flow") === "signup")) {
        if (!storedIntent.ok) {
          fail("Something went wrong while signing you in.");
          return;
        }
        const profile = await initializeSignupProfile({
          fullName: storedIntent.value.fullName,
          signupProvider: storedIntent.value.method,
          ageDeclaredAt: null,
          termsVersion: storedIntent.value.termsVersion,
          privacyPolicyVersion: storedIntent.value.privacyVersion,
          legalAcceptedAt: storedIntent.value.acceptedAt,
        });
        if (!mounted() || !profile.ok) {
          fail("Something went wrong while signing you in.");
          return;
        }
        clearSignupIntent();
        target = profile.value.onboardingStatus === "incomplete" ? "/onboarding/welcome" : destination;
      }
      if (!mounted() || completed) return;
      completed = true;
      cleanCallbackUrl(callback.retryNext);
      setView("success");
      redirectTimer.current = window.setTimeout(() => {
        if (mounted()) navigate({ to: target as "/home" });
      }, 600);
    };

    if (immediateError) {
      fail(immediateError);
    } else {
      const unsubscribe = auth.subscribe((state) => {
        if (!hasCode && state.session) {
          void establishRecoveryFlow().then((established) => established ? complete() : fail("Something went wrong while signing you in."));
        }
      });

      if (hasCode) {
        void getSupabaseClient().auth.exchangeCodeForSession(params.get("code")!).then(({ data, error: exchangeError }) => {
          if (!mounted() || completed) return;
          if (exchangeError || !data.session) {
            fail("Something went wrong while signing you in.");
            return;
          }
          void establishRecoveryFlow().then((established) => established ? complete() : fail("Something went wrong while signing you in."));
        }).catch(() => fail("Something went wrong while signing you in."));
      } else {
        void auth.getSession().then((result) => {
          if (!mounted() || completed) return;
          if (result.ok && result.value) void establishRecoveryFlow().then((established) => established ? complete() : fail("Something went wrong while signing you in."));
        }).catch(() => undefined);
      }

      const timeout = window.setTimeout(() => fail("Something went wrong while signing you in."), 10_000);
      return () => {
        unsubscribe();
        window.clearTimeout(timeout);
        if (redirectTimer.current !== undefined) window.clearTimeout(redirectTimer.current);
        queueMicrotask(() => {
          if (lifecycle.current.generation === generation) lifecycle.current.mounted = false;
        });
      };
    }

    return () => {
      if (redirectTimer.current !== undefined) window.clearTimeout(redirectTimer.current);
      queueMicrotask(() => {
        if (lifecycle.current.generation === generation) lifecycle.current.mounted = false;
      });
    };
  }, [navigate]);

  if (view === "success") {
    return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title="You're in" subtitle="Redirecting to your workspace...">
      <div className="motion-safe:animate-fade-up" role="status" aria-live="polite"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#5CE1C6] to-[#3FC9AC] shadow-[0_0_30px_rgba(92,225,198,0.2)]" aria-hidden="true"><Check className="h-8 w-8 text-[#071016]" /></div></div>
    </AuthShell>;
  }

  if (view === "error") {
    return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title="We couldn't sign you in" subtitle={error}>
      <div className="motion-safe:animate-fade-up text-center" role="alert" aria-live="polite"><div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#F5B14C]/80 to-[#D98727] shadow-[0_0_30px_rgba(245,177,76,0.2)]" aria-hidden="true"><AlertTriangle className="h-8 w-8 text-white" /></div><Link to="/login" search={retryNext !== "/home" ? { next: retryNext } : undefined} className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-sm font-medium text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Try again</Link><Link to="/" className="mt-3 inline-flex h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="h-4 w-4" /> Back to home</Link></div>
    </AuthShell>;
  }

  return <AuthShell quiet brandLabel="ArVO" centerHeader headingRef={headingRef} title="Signing you in" subtitle="Just a moment while we get your workspace ready.">
    <div className="text-center" role="status" aria-live="polite"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#7A6BF0] to-[#8B7CFF] shadow-[0_0_30px_rgba(139,124,255,0.2)]" aria-hidden="true"><Loader2 className="motion-safe:animate-spin motion-reduce:animate-pulse h-8 w-8 text-white duration-1000" /></div><div className="mt-6 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full w-1/3 animate-pulse rounded-full bg-primary motion-reduce:animate-pulse" /></div></div>
  </AuthShell>;
}
