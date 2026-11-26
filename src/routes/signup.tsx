import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { AuthShell } from "@/shared/components/auth-shell";
import { SignupContent } from "@/shared/components/auth/SignupContent";
import type { SignupFormErrors } from "@/shared/components/auth/signup-types";
import {
  evaluatePasswordStrength,
  type PasswordStrength,
} from "@/shared/components/auth/password-strength";
import { getSupabaseAuth } from "@/infrastructure/auth";
import {
  authCallbackUrl,
  providerErrorMessage,
  safeAuthDestination,
} from "@/infrastructure/auth/auth-redirect";
import {
  clearSignupIntent,
  createSignupIntent,
  writeSignupIntent,
  type SignupMethod,
} from "@/infrastructure/auth/signup-intent";
import {
  hasConfiguredLegalDocuments,
  readLegalDocuments,
} from "@/infrastructure/auth/legal-documents";
import { initializeSignupProfile, postAuthDestination } from "@/domains/profile";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({
    next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home"),
  }),
  beforeLoad: async () => {
    const result = await getSupabaseAuth().getSession();
    if (result.ok && result.value) {
      const destination = await postAuthDestination("/home", result.value.identity.displayName);
      throw redirect({ to: destination as "/home" });
    }
  },
  head: () => ({ meta: [{ title: "Sign up — ArVO" }] }),
  component: SignupPage,
});

export {
  evaluatePasswordStrength,
  passwordStrength,
} from "@/shared/components/auth/password-strength";
export type { PasswordStrength } from "@/shared/components/auth/password-strength";

export interface SignupFormValues {
  name: string;
  email: string;
  password: string;
  confirm?: string;
}
export type { SignupFormErrors } from "@/shared/components/auth/signup-types";

export function signupVerificationSearch(
  email: string,
  next?: string,
): { email: string; next: string } {
  return { email: email.trim(), next: safeAuthDestination(next ?? "/home") };
}

export function signupVerificationDestination(email: string, next?: string): string {
  const search = signupVerificationSearch(email, next);
  return `/verify-email?email=${encodeURIComponent(search.email)}&next=${encodeURIComponent(search.next)}`;
}

export function isExplicitDuplicateSignupError(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes("user already registered") || normalized.includes("already exists");
}

export function validateSignupForm(
  values: SignupFormValues,
  legalAvailable: boolean,
): SignupFormErrors {
  const errors: SignupFormErrors = {};
  if (!values.name.trim()) errors.name = "Enter your full name";
  if (!values.email.trim()) errors.email = "Enter a valid email address";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    errors.email = "Enter a valid email address";
  if (!values.password) errors.password = "Use at least 8 characters";
  else if (values.password.length < 8) errors.password = "Use at least 8 characters";
  if (!legalAvailable)
    errors.legal = "Signup is unavailable until the legal documents are configured.";
  return errors;
}

function SignupPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const legal = useMemo(() => readLegalDocuments(), []);
  const legalAvailable = hasConfiguredLegalDocuments(legal);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<SignupFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const values = { name, email, password };

  const displayName = name.trim();
  const makeIntent = (method: SignupMethod) =>
    createSignupIntent({
      method,
      fullName: method === "email" ? displayName : null,
      termsVersion: legal.termsVersion ?? "",
      privacyVersion: legal.privacyVersion ?? "",
    });
  const validate = (fields = true) => {
    const nextErrors = validateSignupForm(values, legalAvailable);
    if (fields) setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };
  const validateField = (field: "name" | "email" | "password") => {
    const nextErrors = validateSignupForm(values, legalAvailable);
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
  };

  const beforeOAuth = async (provider: "github" | "google") => {
    if (!legalAvailable) {
      setErrors({ legal: "Signup is unavailable until the legal documents are configured." });
      return false;
    }
    const intent = makeIntent(provider);
    if (!intent.ok) {
      setErrors({ legal: intent.error });
      return false;
    }
    const saved = writeSignupIntent(intent.value);
    if (!saved.ok) {
      setErrors({ legal: saved.error });
      return false;
    }
    return true;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched({ name: true, email: true, password: true });
    if (loading || submitting.current || !validate()) return;
    const intent = makeIntent("email");
    if (!intent.ok) {
      setErrors({ legal: intent.error });
      return;
    }
    const saved = writeSignupIntent(intent.value);
    if (!saved.ok) {
      setErrors({ legal: saved.error });
      return;
    }
    submitting.current = true;
    setLoading(true);
    try {
      const result = await getSupabaseAuth().signUp(
        email.trim(),
        password,
        displayName,
        authCallbackUrl(signupVerificationDestination(email, next), "signup"),
      );
      if (!result.ok) {
        const message = result.error.message.toLowerCase();
        if (isExplicitDuplicateSignupError(result.error.message)) {
          setErrors({
            email:
              "An account may already exist with this email. Try signing in or resetting your password.",
          });
        } else {
          toast.error(providerErrorMessage(result.error.message));
        }
        return;
      }
      if (!result.value.userCreated) {
        setErrors({
          email:
            "An account may already exist with this email. Try signing in or resetting your password.",
        });
        return;
      }
      if (!result.value.session) {
        navigate({ to: "/verify-email", search: signupVerificationSearch(email, next) });
        return;
      }
      const profile = await initializeSignupProfile({
        fullName: displayName,
        signupProvider: "email",
        termsVersion: intent.value.termsVersion,
        privacyPolicyVersion: intent.value.privacyVersion,
        legalAcceptedAt: intent.value.acceptedAt,
      });
      if (!profile.ok) {
        toast.error(`Account created, but profile setup is incomplete: ${profile.error.message}`);
        return;
      }
      clearSignupIntent();
      navigate({ to: "/verify-email", search: signupVerificationSearch(email, next) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication is not configured.");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <AuthShell
      compact
      quiet
      brandLabel="ArVO"
      title="Create your account"
      subtitle="Start with your ArVO workspace."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            search={next ? { next } : undefined}
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignupContent
        legal={legal}
        legalAvailable={legalAvailable}
        loading={loading}
        name={name}
        email={email}
        password={password}
        showPassword={show}
        errors={errors}
        touched={touched}
        redirectTo={authCallbackUrl(next ?? "/home", "signup")}
        onBeforeOAuth={beforeOAuth}
        onOAuthError={(message) => toast.error(providerErrorMessage(message))}
        onSubmit={onSubmit}
        onNameChange={(event) => {
          setName(event.target.value);
          if (touched.name) validateField("name");
        }}
        onNameBlur={() => {
          setTouched((current) => ({ ...current, name: true }));
          validateField("name");
        }}
        onEmailChange={(event) => {
          setEmail(event.target.value);
          if (touched.email) validateField("email");
        }}
        onEmailBlur={() => {
          setTouched((current) => ({ ...current, email: true }));
          validateField("email");
        }}
        onPasswordChange={(event) => {
          setPassword(event.target.value);
          if (touched.password) validateField("password");
        }}
        onPasswordBlur={() => {
          setTouched((current) => ({ ...current, password: true }));
          validateField("password");
        }}
        onTogglePassword={() => setShow((current) => !current)}
      />
    </AuthShell>
  );
}
