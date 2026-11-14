import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Checkbox } from "@/shared/ui/checkbox";
import { Separator } from "@/shared/ui/separator";
import { AuthShell, OAuthButtons } from "@/shared/components/auth-shell";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({ next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home") }),
  beforeLoad: async ({ search }) => {
    const result = await getSupabaseAuth().getSession();
    if (result.ok && result.value) throw redirect({ to: "/home" });
    void search;
  },
  head: () => ({ meta: [{ title: "Sign in — Arvo" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");

  const validate = () => {
    const e: typeof errors = {};
    if (!email) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Invalid email address";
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
      toast.error(providerErrorMessage(result.error.message));
      return;
    }
    if (!result.value) {
      setState("error");
      toast.error("Authentication did not return a session. Please try again.");
      return;
    }
    setState("success");
    toast.success("Welcome back");
    navigate({ to: next ?? "/home" as "/home" });
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Arvo workspace."
      footer={<>Don't have an account? <Link to="/signup" className="text-foreground hover:underline">Sign up</Link></>}
    >
      <OAuthButtons disabled={state === "loading"} onError={(message) => toast.error(providerErrorMessage(message))} />

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>

      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs">Email</Label>
          <Input
            id="email" type="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com" className="h-10"
            aria-invalid={!!errors.email}
          />
          {errors.email && <p className="text-[11px] text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs">Password</Label>
            <Link to="/forgot-password" className="text-[11px] text-muted-foreground hover:text-foreground">Forgot?</Link>
          </div>
          <div className="relative">
            <Input
              id="password" type={show ? "text" : "password"} value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" className="h-10 pr-9"
              aria-invalid={!!errors.password}
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground" aria-label="Toggle password">
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          {errors.password && <p className="text-[11px] text-destructive">{errors.password}</p>}
        </div>

        <label className="flex items-center gap-2 select-none cursor-pointer pt-1">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} id="remember" />
          <span className="text-xs text-muted-foreground">Remember me for 30 days</span>
        </label>

        <Button type="submit" disabled={state === "loading"} className="w-full h-10 gap-2 mt-2">
          {state === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
          {state === "success" && <CheckCircle2 className="h-4 w-4" />}
          {state === "idle" || state === "error" ? <>Sign in <ArrowRight className="h-4 w-4" /></> :
            state === "loading" ? "Signing in…" : "Signed in"}
        </Button>
      </form>
    </AuthShell>
  );
}
