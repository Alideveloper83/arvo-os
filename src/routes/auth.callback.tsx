import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getSupabaseAuth, getSupabaseClient } from "@/infrastructure/auth";
import {
  recoveryCredential,
  recoveryFlowId,
  setActiveRecoveryFlow,
} from "@/infrastructure/auth/recovery-flow";
import {
  clearSignupIntent,
  readSignupIntent,
  type SignupIntent,
} from "@/infrastructure/auth/signup-intent";
import { resolveOAuthDisplayName } from "@/infrastructure/auth/oauth-name";
import { initializeSignupProfile, postAuthDestination } from "@/domains/profile";
import { Button } from "@/shared/ui/button";
import { AuthShell } from "@/shared/components/auth-shell";
import { AuthStatusState } from "@/shared/components/auth-status-state";

type CallbackView = "signing-in" | "success" | "error";

const CALLBACK_KEYS = [
  "access_token",
  "refresh_token",
  "code",
  "error",
  "error_code",
  "error_description",
  "type",
  "flow",
];
const DEFAULT_DESTINATION = "/home";

export function safeCallbackDestination(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /^[a-z][a-z\d+.-]*:/i.test(value)
  ) {
    return DEFAULT_DESTINATION;
  }
  return value;
}

export function callbackDestination(params: URLSearchParams): {
  destination: string;
  retryNext: string;
  recovery: boolean;
} {
  const retryNext = safeCallbackDestination(params.get("next"));
  const recovery = params.get("type") === "recovery";
  return { destination: recovery ? "/reset-password" : retryNext, retryNext, recovery };
}

export function isSignupVerificationCallback(params: URLSearchParams): boolean {
  return params.get("type") === "signup";
}

export function callbackErrorMessage(params: URLSearchParams): string | null {
  if (!params.has("error") && !params.has("error_code") && !params.has("error_description"))
    return null;
  const value = [params.get("error"), params.get("error_code"), params.get("error_description")]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (
    value.includes("access_denied") ||
    value.includes("access denied") ||
    value.includes("cancel")
  )
    return "Sign-in was cancelled. You can try again.";
  if (
    value.includes("otp_expired") ||
    value.includes("expired") ||
    value.includes("already used") ||
    value.includes("invalid token") ||
    value.includes("used")
  )
    return "This link has expired or was already used.";
  if (
    value.includes("not confirmed") ||
    value.includes("unconfirmed") ||
    value.includes("email_not_confirmed")
  )
    return "We couldn't verify your email with that provider.";
  return "Something went wrong while signing you in.";
}

export function shouldInitializeSignupProfile(
  recovery: boolean,
  hasSignupIntent: boolean,
  flow: string | null,
): boolean {
  return !recovery && (hasSignupIntent || flow === "signup");
}

export function signupProfileInputFromIntent(
  intent: SignupIntent,
  providerMetadata?: Record<string, unknown> | null,
) {
  const fullName =
    intent.fullName?.trim() || resolveOAuthDisplayName(intent.method, providerMetadata);
  if (!fullName) return null;
  return {
    fullName,
    signupProvider: intent.method,
    termsVersion: intent.termsVersion,
    privacyPolicyVersion: intent.privacyVersion,
    legalAcceptedAt: intent.acceptedAt,
  };
}

function callbackParams(): URLSearchParams {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  hash.forEach((value, key) => {
    if (!params.has(key)) params.set(key, value);
  });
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
  const [successTarget, setSuccessTarget] = useState("/home");
  const [verificationSuccess, setVerificationSuccess] = useState(false);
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
    const signupVerification = isSignupVerificationCallback(params);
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
      if (shouldInitializeSignupProfile(recovery, storedIntent.ok, params.get("flow"))) {
        if (!storedIntent.ok) {
          fail("Something went wrong while signing you in.");
          return;
        }
        const { data: currentUser } = await getSupabaseClient().auth.getUser();
        const profileInput = signupProfileInputFromIntent(
          storedIntent.value,
          currentUser.user?.user_metadata as Record<string, unknown> | undefined,
        );
        if (!profileInput) {
          target = `/complete-profile?next=${encodeURIComponent(callback.retryNext)}`;
        } else {
          const profile = await initializeSignupProfile(profileInput);
          if (!mounted() || !profile.ok) {
            fail("Something went wrong while signing you in.");
            return;
          }
          clearSignupIntent();
          target =
            profile.value.onboardingStatus === "incomplete" ? "/onboarding/welcome" : destination;
        }
      }
      if (!recovery) {
        const session = await auth.getSession();
        if (!session.ok || !session.value) {
          fail("Your session could not be restored. Please sign in again.");
          return;
        }
        target = await postAuthDestination(target, session.value.identity.displayName);
      }
      if (!mounted() || completed) return;
      completed = true;
      cleanCallbackUrl(callback.retryNext);
      setSuccessTarget(target);
      setVerificationSuccess(signupVerification && !recovery);
      setView("success");
      if (!(signupVerification && !recovery)) {
        redirectTimer.current = window.setTimeout(() => {
          if (mounted()) navigate({ to: target as "/home" });
        }, 600);
      }
    };

    if (immediateError) {
      fail(immediateError);
    } else {
      const unsubscribe = auth.subscribe((state) => {
        if (!hasCode && state.session) {
          void establishRecoveryFlow().then((established) =>
            established ? complete() : fail("Something went wrong while signing you in."),
          );
        }
      });

      if (hasCode) {
        void getSupabaseClient()
          .auth.exchangeCodeForSession(params.get("code")!)
          .then(({ data, error: exchangeError }) => {
            if (!mounted() || completed) return;
            if (exchangeError || !data.session) {
              fail("Something went wrong while signing you in.");
              return;
            }
            void establishRecoveryFlow().then((established) =>
              established ? complete() : fail("Something went wrong while signing you in."),
            );
          })
          .catch(() => fail("Something went wrong while signing you in."));
      } else {
        void auth
          .getSession()
          .then((result) => {
            if (!mounted() || completed) return;
            if (result.ok && result.value)
              void establishRecoveryFlow().then((established) =>
                established ? complete() : fail("Something went wrong while signing you in."),
              );
          })
          .catch(() => undefined);
      }

      const timeout = window.setTimeout(
        () => fail("Something went wrong while signing you in."),
        10_000,
      );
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
    return (
      <AuthShell
        quiet
        brandLabel="ArVO"
        centerHeader
        headingRef={headingRef}
        title={verificationSuccess ? "Email successfully verified!" : "You're in"}
        subtitle={
          verificationSuccess
            ? "Your email address has been confirmed. Your ArVO account is ready."
            : "Redirecting to your workspace..."
        }
      >
        <AuthStatusState variant="success">
          {verificationSuccess && (
            <Button
              type="button"
              onClick={() => navigate({ to: successTarget as "/home" })}
              className="mt-6 h-11 w-full rounded-[10px] shadow-glow"
            >
              {successTarget === "/onboarding/welcome" ? "Continue to setup" : "Continue"}
            </Button>
          )}
        </AuthStatusState>
      </AuthShell>
    );
  }

  if (view === "error") {
    return (
      <AuthShell
        quiet
        brandLabel="ArVO"
        centerHeader
        headingRef={headingRef}
        title="We couldn't sign you in"
        subtitle={error}
      >
        <AuthStatusState variant="error">
          <Link
            to="/login"
            search={retryNext !== "/home" ? { next: retryNext } : undefined}
            className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-sm font-medium text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </Link>
          <Link
            to="/"
            className="mt-3 inline-flex h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </AuthStatusState>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      quiet
      brandLabel="ArVO"
      centerHeader
      headingRef={headingRef}
      title="Signing you in"
      subtitle="Just a moment while we get your workspace ready."
    >
      <AuthStatusState variant="loading" />
    </AuthShell>
  );
}
