import { Outlet, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { XosLogo } from "@/shared/components/xos-logo";
import { auth } from "@/infrastructure/auth";
import { useOnboardingState } from "../hooks/use-onboarding-state";

export const ONBOARDING_STEPS = [
  { path: "/onboarding/welcome", label: "Welcome" },
  { path: "/onboarding/role", label: "Role" },
  { path: "/onboarding/goals", label: "Goals" },
  { path: "/onboarding/connect-tools", label: "Tools" },
  { path: "/onboarding/project", label: "Project" },
  { path: "/onboarding/ai-setup", label: "AI setup" },
] as const;

export function OnboardingLayout({ step, children, canContinue = true, continueLabel = "Continue", onContinue }: { step: number; children: React.ReactNode; canContinue?: boolean; continueLabel?: string; onContinue?: () => void }) {
  const navigate = useNavigate();
  const previous = ONBOARDING_STEPS[Math.max(0, step - 2)];
  const next = ONBOARDING_STEPS[step + 1];
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="absolute inset-0 bg-grid opacity-[0.06] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="absolute -top-32 left-1/2 h-96 w-[800px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <XosLogo />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>{step === 0 ? "Start here" : `Step ${step} of ${ONBOARDING_STEPS.length}`}</span>
          <button onClick={() => { auth.clear(); navigate({ to: "/" }); }} className="transition-colors hover:text-foreground">Sign out</button>
        </div>
      </header>
      {step > 0 && <div className="relative z-10 mx-auto max-w-5xl px-6"><div className="flex gap-1.5">{ONBOARDING_STEPS.slice(1).map((item, index) => <div key={item.path} className={`h-1 flex-1 rounded-full transition-colors ${index < step ? "bg-primary" : "bg-muted"}`} />)}</div></div>}
      <main className="relative z-10 mx-auto max-w-5xl px-6 py-10 md:py-14"><div className="animate-fade-up">{children}</div>
        {onContinue && <div className="mt-10 flex items-center justify-between border-t border-border pt-6"><Button variant="ghost" onClick={() => previous && navigate({ to: previous.path })} disabled={!previous} className="gap-1.5"><ArrowLeft className="h-4 w-4" /> Back</Button><Button onClick={onContinue} disabled={!canContinue} className="h-10 gap-1.5 px-5">{continueLabel} <ArrowRight className="h-4 w-4" /></Button></div>}
      </main>
    </div>
  );
}

export function OnboardingFrame() {
  return <Outlet />;
}

export function StepHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <div className="mb-8 text-center"><p className="text-[11px] uppercase tracking-widest text-primary">{eyebrow}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{description}</p></div>; }

export function useStepState() { return useOnboardingState(); }