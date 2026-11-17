import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Separator } from "@/shared/ui/separator";
import { AuthShell, OAuthButtons } from "@/shared/components/auth-shell";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl, providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({ next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home") }),
  beforeLoad: async ({ search }) => {
    const result = await getSupabaseAuth().getSession();
    if (result.ok && result.value) throw redirect({ to: "/home" });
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
    navigate({ to: next ?? "/home" as "/home" });
  };

  return (
    <AuthShell
      quiet
      brandLabel="ArVO"
      title="Welcome back"
      subtitle="Sign in to your ArVO workspace."
      footer={<>Don't have an account? <Link to="/signup" search={next ? { next } : undefined} className="font-medium text-[#8B7CFF] hover:underline">Sign up</Link></>}
    >
      <OAuthButtons split rememberLastProvider redirectTo={authCallbackUrl(next ?? "/home")} disabled={state === "loading"} onError={(message) => toast.error(providerErrorMessage(message))} />

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="whitespace-nowrap text-xs text-[#A8AEC0]">or continue with email</span>
        <Separator className="flex-1" />
      </div>

      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-medium text-white">Email</Label>
          <Input
            id="email" type="email" value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((current) => ({ ...current, email: undefined })); }}
            placeholder="you@company.com" autoComplete="email" className="h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
            aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && <p id="email-error" className="flex items-center gap-1 text-[13px] text-[#F87171]" aria-live="polite"><AlertCircle className="h-3.5 w-3.5" />{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-[13px] font-medium text-white">Password</Label>
            <Link to="/forgot-password" className="text-[13px] text-[#8B7CFF] hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <Input
              id="password" type={show ? "text" : "password"} value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((current) => ({ ...current, password: undefined })); }}
              placeholder="••••••••" autoComplete="current-password" className="h-11 border-input bg-background/50 pr-10 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
              aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined}
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          {errors.password && <p id="password-error" className="flex items-center gap-1 text-[13px] text-[#F87171]" aria-live="polite"><AlertCircle className="h-3.5 w-3.5" />{errors.password}{errors.password === "Please verify your email first" && <Link to="/verify-email" search={{ email }} className="ml-1 text-[#8B7CFF] underline">Resend</Link>}</p>}
        </div>

        <Button type="submit" disabled={state === "loading"} className="mt-2 h-11 w-full gap-2 rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring">
          {state === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
          {state === "loading" ? "Signing in..." : <>Sign in <ArrowRight className="h-4 w-4" /></>}
        </Button>
      </form>
    </AuthShell>
  );
}
