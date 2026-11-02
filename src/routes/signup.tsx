import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Checkbox } from "@/shared/ui/checkbox";
import { Separator } from "@/shared/ui/separator";
import { AuthShell, OAuthButtons } from "@/shared/components/auth-shell";
import { auth, sleep } from "@/infrastructure/auth";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — Arvo" }] }),
  component: SignupPage,
});

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s; // 0-4
}
const strengthLabel = ["Too weak", "Weak", "Fair", "Strong", "Excellent"];
const strengthColor = ["bg-destructive", "bg-destructive", "bg-warning", "bg-primary", "bg-success"];

function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const score = useMemo(() => strength(password), [password]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Name is required";
    if (!email) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Invalid email";
    if (!password) e.password = "Password is required";
    else if (score < 2) e.password = "Choose a stronger password";
    if (confirm !== password) e.confirm = "Passwords don't match";
    if (!terms) e.terms = "You must accept the terms";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await sleep(900);
    auth.signUp(email, name);
    toast.success("Local demo account created", { description: "No email sent. Continue to simulate verification." });
    setLoading(false);
    navigate({ to: "/verify-email" });
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Create a local demo account. No email will be sent; verification is simulated."
      footer={<>Already have one? <Link to="/login" className="text-foreground hover:underline">Sign in</Link></>}
    >
      <OAuthButtons disabled={loading} />

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>

      <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs">Full name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Karpov" className="h-10" />
          {errors.name && <p className="text-[11px] text-destructive">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="h-10" />
          {errors.email && <p className="text-[11px] text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-xs">Password</Label>
          <div className="relative">
            <Input id="password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="h-10 pr-9" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          {password && (
            <div className="space-y-1 pt-0.5">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < score ? strengthColor[score] : "bg-muted"}`} />
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground">{strengthLabel[score]}</p>
            </div>
          )}
          {errors.password && <p className="text-[11px] text-destructive">{errors.password}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm" className="text-xs">Confirm password</Label>
          <Input id="confirm" type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" className="h-10" />
          {errors.confirm && <p className="text-[11px] text-destructive">{errors.confirm}</p>}
        </div>

        <label className="flex items-start gap-2 select-none cursor-pointer pt-1">
          <Checkbox checked={terms} onCheckedChange={(v) => setTerms(!!v)} id="terms" className="mt-0.5" />
          <span className="text-xs text-muted-foreground leading-relaxed">
            I agree to the <a href="#" className="text-foreground hover:underline">Terms</a> and <a href="#" className="text-foreground hover:underline">Privacy Policy</a>.
          </span>
        </label>
        {errors.terms && <p className="text-[11px] text-destructive">{errors.terms}</p>}

        <Button type="submit" disabled={loading} className="w-full h-10 gap-2 mt-2">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating local demo account…</> : <>Create local demo account <ArrowRight className="h-4 w-4" /></>}
        </Button>
      </form>
    </AuthShell>
  );
}
