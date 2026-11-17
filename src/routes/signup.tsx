import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Separator } from "@/shared/ui/separator";
import { AuthShell, OAuthButtons } from "@/shared/components/auth-shell";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { authCallbackUrl, providerErrorMessage, safeAuthDestination } from "@/infrastructure/auth/auth-redirect";
import { clearSignupIntent, createSignupIntent, writeSignupIntent, type SignupMethod } from "@/infrastructure/auth/signup-intent";
import { hasConfiguredLegalDocuments, readLegalDocuments } from "@/infrastructure/auth/legal-documents";
import { initializeSignupProfile } from "@/domains/profile";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({ next: safeAuthDestination(typeof search.next === "string" ? search.next : "/home") }),
  beforeLoad: async () => { const result = await getSupabaseAuth().getSession(); if (result.ok && result.value) throw redirect({ to: "/home" }); },
  head: () => ({ meta: [{ title: "Sign up — ArVO" }] }),
  component: SignupPage,
});

const COMMON_WEAK_PASSWORDS = new Set(["password", "password1", "12345678", "qwerty", "qwerty123", "letmein", "welcome", "admin", "iloveyou"]);
const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong", "Excellent"] as const;

export interface PasswordStrength { score: number; label: typeof STRENGTH_LABELS[number]; unmet: string[] }

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: "Too weak", unmet: ["Use at least 8 characters."] };
  const lower = password.toLowerCase();
  const unmet: string[] = [];
  if (password.length < 8) unmet.push("Use at least 8 characters.");
  if (!/[a-z]/.test(password)) unmet.push("Add a lowercase letter.");
  if (!/[A-Z]/.test(password)) unmet.push("Add an uppercase letter.");
  if (!/[0-9]/.test(password)) unmet.push("Add a number.");
  if (!/[^A-Za-z0-9]/.test(password)) unmet.push("Add a symbol.");
  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;
  let score = (password.length >= 8 ? 1 : 0) + (password.length >= 12 ? 1 : 0) + variety;
  if (COMMON_WEAK_PASSWORDS.has(lower) || /^(.)\1+$/.test(password) || /^(012345|123456|654321|qwerty)/i.test(password)) score = 0;
  score = Math.min(5, score);
  return { score, label: STRENGTH_LABELS[score], unmet };
}

export function passwordStrength(password: string): number { return evaluatePasswordStrength(password).score; }

export interface SignupFormValues { name: string; email: string; password: string; confirm?: string }
export type SignupFormErrors = Record<string, string>;

export function deriveDisplayName(email: string): string {
  const localPart = email.trim().split("@")[0] ?? "";
  return localPart.replace(/[._+-]+/g, " ").trim().replace(/\b\w/g, (letter) => letter.toUpperCase()) || localPart;
}

export function signupVerificationSearch(email: string, next?: string): { email: string; next: string } {
  return { email: email.trim(), next: safeAuthDestination(next ?? "/home") };
}

export function signupVerificationDestination(email: string, next?: string): string {
  const search = signupVerificationSearch(email, next);
  return `/verify-email?email=${encodeURIComponent(search.email)}&next=${encodeURIComponent(search.next)}`;
}

export function validateSignupForm(values: SignupFormValues, legalAvailable: boolean): SignupFormErrors {
  const errors: SignupFormErrors = {};
  if (!values.email.trim()) errors.email = "Enter a valid email address";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address";
  if (!values.password) errors.password = "Use at least 8 characters";
  else if (values.password.length < 8) errors.password = "Use at least 8 characters";
  if (!legalAvailable) errors.legal = "Signup is unavailable until the legal documents are configured.";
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
  const values = { name, email, password };

  const displayName = name.trim() || deriveDisplayName(email);
  const makeIntent = (method: SignupMethod) => createSignupIntent({ method, fullName: method === "email" ? displayName : null, termsVersion: legal.termsVersion ?? "", privacyVersion: legal.privacyVersion ?? "" });
  const validate = (fields = true) => {
    const nextErrors = validateSignupForm(values, legalAvailable);
    if (fields) setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };
  const validateField = (field: "email" | "password") => {
    const nextErrors = validateSignupForm(values, legalAvailable);
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
  };

  const beforeOAuth = async (provider: "github" | "google") => {
    if (!legalAvailable) { setErrors({ legal: "Signup is unavailable until the legal documents are configured." }); return false; }
    const intent = makeIntent(provider);
    if (!intent.ok) { setErrors({ legal: intent.error }); return false; }
    const saved = writeSignupIntent(intent.value);
    if (!saved.ok) { setErrors({ legal: saved.error }); return false; }
    return true;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched({ email: true, password: true });
    if (loading || !validate()) return;
    const intent = makeIntent("email");
    if (!intent.ok) { setErrors({ legal: intent.error }); return; }
    const saved = writeSignupIntent(intent.value);
    if (!saved.ok) { setErrors({ legal: saved.error }); return; }
    setLoading(true);
    try {
      const result = await getSupabaseAuth().signUp(email.trim(), password, displayName, authCallbackUrl(signupVerificationDestination(email, next), "signup"));
      if (!result.ok) {
        const message = result.error.message.toLowerCase();
        if (message.includes("user already registered") || message.includes("already exists")) {
          setErrors({ email: "An account with this email already exists." });
        } else {
          toast.error(providerErrorMessage(result.error.message));
        }
        return;
      }
      if (!result.value) {
        navigate({ to: "/verify-email", search: signupVerificationSearch(email, next) });
        return;
      }
      const profile = await initializeSignupProfile({ fullName: displayName, signupProvider: "email", ageDeclaredAt: null, termsVersion: intent.value.termsVersion, privacyPolicyVersion: intent.value.privacyVersion, legalAcceptedAt: intent.value.acceptedAt });
      if (!profile.ok) { toast.error(`Account created, but profile setup is incomplete: ${profile.error.message}`); return; }
      clearSignupIntent();
      navigate({ to: "/verify-email", search: signupVerificationSearch(email, next) });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Authentication is not configured."); }
    finally { setLoading(false); }
  };

  return <AuthShell quiet brandLabel="ArVO" title="Create your account" subtitle="Start with your ArVO workspace." footer={<>Already have an account? <Link to="/login" search={next ? { next } : undefined} className="font-medium text-primary hover:underline">Sign in</Link></>}>
    <OAuthButtons split rememberLastProvider disabled={loading || !legalAvailable} onBeforeStart={beforeOAuth} redirectTo={authCallbackUrl(next ?? "/home", "signup")} onError={(message) => toast.error(providerErrorMessage(message))} />
    <div className="my-6 flex items-center gap-3"><Separator className="flex-1" /><span className="whitespace-nowrap text-xs text-muted-foreground">or sign up with email</span><Separator className="flex-1" /></div>
    <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
      <div className="space-y-1.5"><Label htmlFor="name" className="text-[13px] font-medium text-white">Name <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="How should we call you?" className="h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring" /></div>
      <div className="space-y-1.5"><Label htmlFor="email" className="text-[13px] font-medium text-white">Email</Label><Input id="email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); if (touched.email) validateField("email"); }} onBlur={() => { setTouched((current) => ({ ...current, email: true })); validateField("email"); }} autoComplete="email" placeholder="you@company.com" aria-invalid={Boolean(touched.email && errors.email)} aria-describedby={touched.email && errors.email ? "email-error" : undefined} className="h-11 border-input bg-background/50 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring" />{touched.email && errors.email && <p id="email-error" className="flex items-center gap-1 text-[13px] text-[#F87171]" aria-live="polite"><AlertCircle className="h-3.5 w-3.5" />{errors.email}{errors.email.includes("already exists") && <Link to="/login" className="ml-1 text-primary underline">Sign in</Link>}</p>}</div>
      <PasswordField password={password} show={show} setPassword={setPassword} setShow={setShow} error={touched.password ? errors.password : undefined} onChange={(value) => { setPassword(value); if (touched.password) validateField("password"); }} onBlur={() => { setTouched((current) => ({ ...current, password: true })); validateField("password"); }} />
      <Button type="submit" disabled={loading || !legalAvailable} className="h-11 w-full gap-2 rounded-[10px] bg-gradient-to-b from-primary to-primary/80 text-primary-foreground shadow-glow transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring">{loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account...</> : <>Create account <ArrowRight className="h-4 w-4" /></>}</Button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">By creating an account, you agree to our <a href={legal.termsUrl ?? "/terms"} target="_blank" rel="noreferrer" className="text-primary hover:underline">Terms of Service</a> and <a href={legal.privacyUrl ?? "/privacy"} target="_blank" rel="noreferrer" className="text-primary hover:underline">Privacy Policy</a>.</p>
      {import.meta.env.DEV && legal.isDraft && legalAvailable && <p className="text-center text-xs text-muted-foreground">Development legal documents: {legal.termsVersion}</p>}
    </form>
  </AuthShell>;
}

function PasswordField({ password, show, setPassword, setShow, error, onChange, onBlur }: { password: string; show: boolean; setPassword: (value: string) => void; setShow: (value: boolean) => void; error?: string; onChange: (value: string) => void; onBlur: () => void }) {
  const strength = evaluatePasswordStrength(password);
  const level = password ? Math.min(4, Math.max(1, strength.score)) : 0;
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][level];
  const strengthColor = level === 1 ? "bg-destructive" : level === 2 ? "bg-[#F5B14C]" : level === 3 ? "bg-primary" : "bg-[#5CE1C6]";
  const strengthTextColor = level === 1 ? "text-destructive" : level === 2 ? "text-[#F5B14C]" : level === 3 ? "text-primary" : "text-[#5CE1C6]";
  return <div className="space-y-1">
    <Label htmlFor="password" className="text-[13px] font-medium text-white">Password</Label>
    <div className="relative"><Input id="password" type={show ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); onChange(event.target.value); }} onBlur={onBlur} autoComplete="new-password" className="h-11 border-input bg-background/50 pr-10 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring" aria-invalid={Boolean(error)} aria-describedby="password-strength" /><button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
    <div id="password-strength" aria-live="polite" className="space-y-1"><div className="flex gap-1.5" role="meter" aria-label={password ? `Password strength: ${strengthLabel}` : "Password strength: empty"} aria-valuemin={0} aria-valuemax={4} aria-valuenow={level}>{[0, 1, 2, 3].map((segment) => <span key={segment} className={`h-1 flex-1 rounded-sm ${segment < level ? strengthColor : "bg-muted/60"}`} />)}</div><div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{password ? strength.unmet.slice(0, 1).join(" ") || "Password meets the basic requirements." : "At least 8 characters"}</span>{password && <span className={`font-medium ${strengthTextColor}`}>{strengthLabel}</span>}</div></div>
    {error && <p className="flex items-center gap-1 text-[13px] text-[#F87171]" aria-live="polite"><AlertCircle className="h-3.5 w-3.5" />{error}</p>}
  </div>;
}
