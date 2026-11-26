import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Separator } from "@/shared/ui/separator";
import { AuthShell, OAuthButtons } from "@/shared/components/auth-shell";
import { AuthPasswordField } from "@/shared/components/auth/AuthPasswordField";
import { AuthSubmitButton } from "@/shared/components/auth/AuthSubmitButton";
import { AuthTextField } from "@/shared/components/auth/AuthTextField";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { postAuthDestination } from "@/domains/profile";
import { authCallbackUrl, providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({
    next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home"),
  }),
  beforeLoad: async ({ search }) => {
    const result = await getSupabaseAuth().getSession();
    if (result.ok && result.value) {
      const destination = await postAuthDestination(search.next, result.value.identity.displayName);
      throw redirect({ to: destination as "/home" });
    }
    void search;
  },
  head: () => ({ meta: [{ title: "Sign in — ArVO" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  const validate = () => {
    const e: typeof errors = {};
    if (!email) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address.";
    if (!password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setState("loading");
    let result;
    try {
      result = await getSupabaseAuth().signIn(email, password);
    } catch (error) {
      setState("error");
      toast.error(error instanceof Error ? error.message : "Authentication is not configured.");
      return;
    }
    if (!result.ok) {
      setState("error");
      const raw = result.error.message.toLowerCase();
      if (raw.includes("email not confirmed") || raw.includes("email_not_confirmed")) {
        setErrors({ password: "Please verify your email first" });
      } else if (raw.includes("invalid login credentials")) {
        setErrors({ password: "Incorrect email or password." });
      } else {
        toast.error(providerErrorMessage(result.error.message));
      }
      return;
    }
    if (!result.value) {
      setState("error");
      toast.error("Authentication did not return a session. Please try again.");
      return;
    }
    toast.success("Welcome back");
    const destination = await postAuthDestination(next, result.value.identity.displayName);
    navigate({ to: destination as "/home" });
  };

  return (
    <AuthShell
      quiet
      brandLabel="ArVO"
      title="Welcome back"
      subtitle="Sign in to your ArVO workspace."
      footer={
        <>
          Don't have an account?{" "}
          <Link
            to="/signup"
            search={next ? { next } : undefined}
            className="font-medium text-[#8B7CFF] hover:underline"
          >
            Sign up
          </Link>
        </>
      }
    >
      <OAuthButtons
        split
        redirectTo={authCallbackUrl(next ?? "/home")}
        disabled={state === "loading"}
        onError={(message) => toast.error(providerErrorMessage(message))}
      />

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="whitespace-nowrap text-xs text-[#A8AEC0]">or continue with email</span>
        <Separator className="flex-1" />
      </div>

      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        <AuthTextField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          placeholder="you@company.com"
          autoComplete="email"
          error={errors.email}
          errorId="email-error"
        />
        <AuthPasswordField
          id="password"
          value={password}
          visible={show}
          onVisibilityChange={() => setShow((current) => !current)}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password}
          errorId="password-error"
          labelAction={
            <Link to="/forgot-password" className="text-[13px] text-[#8B7CFF] hover:underline">
              Forgot password?
            </Link>
          }
        >
          {errors.password === "Please verify your email first" && (
            <Link to="/verify-email" search={{ email }} className="ml-1 text-[#8B7CFF] underline">
              Resend
            </Link>
          )}
        </AuthPasswordField>

        <AuthSubmitButton
          loading={state === "loading"}
          loadingLabel="Signing in..."
          variant="default"
          className="mt-2"
        >
          Sign in <ArrowRight className="h-4 w-4" />
        </AuthSubmitButton>
      </form>
    </AuthShell>
  );
}
