import { Link } from "@tanstack/react-router";
import type { ChangeEventHandler, FocusEventHandler, FormEventHandler } from "react";
import { ArrowRight } from "lucide-react";
import { Separator } from "@/shared/ui/separator";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { AuthPasswordField } from "./AuthPasswordField";
import { AuthTextField } from "./AuthTextField";
import { PasswordStrengthIndicator } from "./PasswordStrengthIndicator";
import { OAuthButtons } from "../auth-shell";
import { evaluatePasswordStrength } from "./password-strength";
import type { SignupFormErrors } from "./signup-types";
import type { LegalDocuments } from "@/infrastructure/auth/legal-documents";

interface SignupContentProps {
  legal: LegalDocuments;
  legalAvailable: boolean;
  loading: boolean;
  name: string;
  email: string;
  password: string;
  showPassword: boolean;
  errors: SignupFormErrors;
  touched: Record<string, boolean>;
  redirectTo: string;
  onBeforeOAuth: (provider: "github" | "google") => Promise<boolean>;
  onOAuthError: (message: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onNameChange: ChangeEventHandler<HTMLInputElement>;
  onNameBlur: FocusEventHandler<HTMLInputElement>;
  onEmailChange: ChangeEventHandler<HTMLInputElement>;
  onEmailBlur: FocusEventHandler<HTMLInputElement>;
  onPasswordChange: ChangeEventHandler<HTMLInputElement>;
  onPasswordBlur: FocusEventHandler<HTMLInputElement>;
  onTogglePassword: () => void;
}

export function SignupContent({
  legal,
  legalAvailable,
  loading,
  name,
  email,
  password,
  showPassword,
  errors,
  touched,
  redirectTo,
  onBeforeOAuth,
  onOAuthError,
  onSubmit,
  onNameChange,
  onNameBlur,
  onEmailChange,
  onEmailBlur,
  onPasswordChange,
  onPasswordBlur,
  onTogglePassword,
}: SignupContentProps) {
  return (
    <>
      <OAuthButtons
        split
        disabled={loading || !legalAvailable}
        onBeforeStart={onBeforeOAuth}
        redirectTo={redirectTo}
        onError={onOAuthError}
      />
      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          or sign up with email
        </span>
        <Separator className="flex-1" />
      </div>
      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        <AuthTextField
          id="name"
          label="Full name"
          value={name}
          onChange={onNameChange}
          onBlur={onNameBlur}
          autoComplete="name"
          placeholder="How should we call you?"
          error={touched.name ? errors.name : undefined}
          errorId="name-error"
        />
        <AuthTextField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={onEmailChange}
          onBlur={onEmailBlur}
          autoComplete="email"
          placeholder="you@company.com"
          error={touched.email ? errors.email : undefined}
          errorId="email-error"
        >
          {errors.email?.includes("already exist") && (
            <>
              <Link to="/login" className="ml-1 text-primary underline">
                Sign in
              </Link>
              <Link to="/forgot-password" className="text-primary underline">
                Reset password
              </Link>
            </>
          )}
        </AuthTextField>
        <AuthPasswordField
          id="password"
          value={password}
          visible={showPassword}
          onVisibilityChange={onTogglePassword}
          onChange={onPasswordChange}
          onBlur={onPasswordBlur}
          autoComplete="new-password"
          describedBy="password-strength"
          error={touched.password ? errors.password : undefined}
          errorId="password-error"
        >
          <PasswordStrengthIndicator
            password={password}
            strength={evaluatePasswordStrength(password)}
          />
        </AuthPasswordField>
        <AuthSubmitButton
          loading={loading}
          loadingLabel="Creating account..."
          variant="default"
          disabled={!legalAvailable}
        >
          Create account <ArrowRight className="h-4 w-4" />
        </AuthSubmitButton>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          By creating an account, you agree to our{" "}
          <a
            href={legal.termsUrl ?? "/terms"}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            Terms of Service
          </a>{" "}
          and{" "}
          <a
            href={legal.privacyUrl ?? "/privacy"}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            Privacy Policy
          </a>
          .
        </p>
        {import.meta.env.DEV && legal.isDraft && legalAvailable && (
          <p className="text-center text-xs text-muted-foreground">
            Development legal documents: {legal.termsVersion}
          </p>
        )}
      </form>
    </>
  );
}
