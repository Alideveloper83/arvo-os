import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { XosLogo } from "@/components/xos-logo";
import { auth, onboarding as onb, defaultOnboarding, sleep } from "@/lib/mock-auth";
import type { OnboardingState } from "@/lib/mock-auth";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, Check, Loader2, Sparkles,
  Code2, Rocket, Palette, GraduationCap, Briefcase,
  Github, Triangle, Send, Figma, HardDrive, Mail,
  Hammer, BookOpen, Users, TrendingUp, Search, FileText, Brain, Target,
} from "lucide-react";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Welcome — Arvo" }] }),
  component: Onboarding,
});

const ROLES = [
  { id: "developer", label: "Developer", icon: Code2, desc: "Ship code, manage repos & deploys" },
  { id: "founder", label: "Founder", icon: Rocket, desc: "Run a startup end-to-end" },
  { id: "creator", label: "Creator", icon: Palette, desc: "Make content, grow audience" },
  { id: "student", label: "Student", icon: GraduationCap, desc: "Learn faster, track progress" },
  { id: "agency", label: "Agency", icon: Briefcase, desc: "Manage clients & projects" },
];

const GOALS = [
  { id: "build", label: "Build Products", icon: Hammer },
  { id: "manage", label: "Manage Projects", icon: Target },
  { id: "learn", label: "Learn Faster", icon: BookOpen },
  { id: "grow", label: "Grow Business", icon: TrendingUp },
  { id: "clients", label: "Manage Clients", icon: Users },
  { id: "research", label: "Research", icon: Search },
  { id: "content", label: "Create Content", icon: FileText },
  { id: "knowledge", label: "Save Knowledge", icon: Brain },
];

const TOOLS = [
  { id: "github", label: "GitHub", icon: Github, desc: "Sync repos, PRs, issues" },
  { id: "vercel", label: "Vercel", icon: Triangle, desc: "Deploy & monitor projects" },
  { id: "telegram", label: "Telegram", icon: Send, desc: "Capture from anywhere" },
  { id: "figma", label: "Figma", icon: Figma, desc: "Embed designs & specs" },
  { id: "gdrive", label: "Google Drive", icon: HardDrive, desc: "Ingest files & docs" },
  { id: "gmail", label: "Gmail", icon: Mail, desc: "Triage & reply with AI" },
];

const TEMPLATES = [
  { id: "startup", label: "Startup", desc: "Roadmap, OKRs, GTM, fundraising", icon: "🚀" },
  { id: "freelance", label: "Freelance", desc: "Clients, invoices, deliverables", icon: "💼" },
  { id: "student", label: "Student", desc: "Courses, notes, deadlines", icon: "🎓" },
  { id: "creator", label: "Creator", desc: "Content calendar, ideas, analytics", icon: "🎨" },
  { id: "blank", label: "Blank", desc: "Start from a clean slate", icon: "✨" },
];

const ICONS = ["🚀", "⚡", "🧠", "🎯", "💡", "🛠️", "🔮", "🌟", "🦄", "🪐", "🧪", "🦊"];

function Onboarding() {
  const navigate = useNavigate();
  const [state, setState] = useState<OnboardingState>(defaultOnboarding());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setState(onb.get());
  }, []);

  // autosave
  useEffect(() => { if (mounted) onb.set(state); }, [state, mounted]);

  const total = 5;
  const setStep = (n: number) => setState((s) => ({ ...s, step: Math.max(1, Math.min(total, n)) }));

  const canNext = useMemo(() => {
    switch (state.step) {
      case 1: return !!state.role;
      case 2: return state.goals.length > 0;
      case 3: return true; // optional
      case 4: return true; // optional
      case 5: return !!(state.workspace.name && state.workspace.name.trim().length > 1);
      default: return true;
    }
  }, [state]);

  const next = () => setStep(state.step + 1);
  const prev = () => setStep(state.step - 1);

  if (!mounted) return <div className="min-h-screen bg-background" />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="absolute inset-0 bg-grid opacity-[0.06] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="absolute -top-32 left-1/2 h-96 w-[800px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <XosLogo />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>Step {state.step} of {total}</span>
          <button onClick={() => { auth.clear(); navigate({ to: "/" }); }} className="hover:text-foreground transition-colors">
            Sign out
          </button>
        </div>
      </header>

      {/* progress */}
      <div className="relative z-10 mx-auto max-w-5xl px-6">
        <div className="flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < state.step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
      </div>

      <main className="relative z-10 mx-auto max-w-5xl px-6 py-10 md:py-14">
        <div key={state.step} className="animate-fade-up">
          {state.step === 1 && <StepRole state={state} setState={setState} />}
          {state.step === 2 && <StepGoals state={state} setState={setState} />}
          {state.step === 3 && <StepTools state={state} setState={setState} />}
          {state.step === 4 && <StepBio state={state} setState={setState} />}
          {state.step === 5 && <StepWorkspace state={state} setState={setState} />}
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
          <Button variant="ghost" onClick={prev} disabled={state.step === 1} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-3">
            {state.step === 3 && (
              <Button variant="ghost" onClick={next} className="text-muted-foreground">Skip for now</Button>
            )}
            {state.step < total ? (
              <Button onClick={next} disabled={!canNext} className="gap-1.5 h-10 px-5">
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <FinishButton state={state} disabled={!canNext} onDone={() => navigate({ to: "/complete" })} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function FinishButton({ state, disabled, onDone }: { state: OnboardingState; disabled: boolean; onDone: () => void }) {
  const [loading, setLoading] = useState(false);
  const finish = async () => {
    setLoading(true);
    await sleep(900);
    onb.set(state);
    auth.markOnboarded();
    onDone();
  };
  return (
    <Button onClick={finish} disabled={disabled || loading} className="gap-1.5 h-10 px-5 shadow-glow">
      {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating workspace…</> : <>Create workspace <Sparkles className="h-4 w-4" /></>}
    </Button>
  );
}

function StepHeader({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
  return (
    <div className="mb-8 text-center">
      <p className="text-[11px] uppercase tracking-widest text-primary">{eyebrow}</p>
      <h1 className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function StepRole({ state, setState }: { state: OnboardingState; setState: React.Dispatch<React.SetStateAction<OnboardingState>> }) {
  return (
    <>
      <StepHeader eyebrow="01 · Identity" title="Who are you?" desc="We'll tailor Arvo to how you work." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ROLES.map((r) => {
          const active = state.role === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setState((s) => ({ ...s, role: r.id }))}
              className={`group relative text-left rounded-xl border p-5 transition-all ${active ? "border-primary bg-primary/5 shadow-glow" : "border-border bg-card hover:border-foreground/20"}`}
            >
              <div className={`grid h-10 w-10 place-items-center rounded-lg ${active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                <r.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-medium">{r.label}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
              {active && <div className="absolute top-3 right-3 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" /></div>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function StepGoals({ state, setState }: { state: OnboardingState; setState: React.Dispatch<React.SetStateAction<OnboardingState>> }) {
  const toggle = (id: string) =>
    setState((s) => ({ ...s, goals: s.goals.includes(id) ? s.goals.filter((g) => g !== id) : [...s.goals, id] }));
  return (
    <>
      <StepHeader eyebrow="02 · Goals" title="What are you here to do?" desc="Select all that apply — you can change this later." />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {GOALS.map((g) => {
          const active = state.goals.includes(g.id);
          return (
            <button
              key={g.id}
              onClick={() => toggle(g.id)}
              className={`relative rounded-xl border p-4 text-left transition-all ${active ? "border-primary bg-primary/5 scale-[1.02]" : "border-border bg-card hover:border-foreground/20"}`}
            >
              <g.icon className={`h-5 w-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
              <p className="mt-3 text-sm font-medium">{g.label}</p>
              {active && <div className="absolute top-2 right-2 grid h-4 w-4 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-2.5 w-2.5" /></div>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function StepTools({ state, setState }: { state: OnboardingState; setState: React.Dispatch<React.SetStateAction<OnboardingState>> }) {
  const [connecting, setConnecting] = useState<string | null>(null);
  const toggle = async (id: string) => {
    if (state.connections[id]) {
      setState((s) => ({ ...s, connections: { ...s.connections, [id]: false } }));
      toast.info("Disconnected");
      return;
    }
    setConnecting(id);
    await sleep(900);
    setState((s) => ({ ...s, connections: { ...s.connections, [id]: true } }));
    setConnecting(null);
    toast.success(`Connected ${TOOLS.find((t) => t.id === id)?.label}`);
  };

  return (
    <>
      <StepHeader eyebrow="03 · Integrations" title="Connect your tools" desc="Arvo plugs into the stack you already use." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TOOLS.map((t) => {
          const connected = !!state.connections[t.id];
          const isConnecting = connecting === t.id;
          return (
            <div key={t.id} className={`rounded-xl border p-4 transition-colors ${connected ? "border-success/40 bg-success/5" : "border-border bg-card"}`}>
              <div className="flex items-start justify-between">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-muted">
                  <t.icon className="h-4 w-4" />
                </div>
                {connected && <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">Connected</span>}
              </div>
              <p className="mt-3 text-sm font-medium">{t.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t.desc}</p>
              <Button
                size="sm" variant={connected ? "outline" : "default"}
                disabled={isConnecting}
                onClick={() => toggle(t.id)}
                className="mt-4 h-8 w-full"
              >
                {isConnecting ? <><Loader2 className="h-3 w-3 animate-spin" /> Connecting…</> : connected ? "Disconnect" : "Connect"}
              </Button>
            </div>
          );
        })}
      </div>
    </>
  );
}

function StepBio({ state, setState }: { state: OnboardingState; setState: React.Dispatch<React.SetStateAction<OnboardingState>> }) {
  const update = (k: keyof OnboardingState["bio"], v: string) =>
    setState((s) => ({ ...s, bio: { ...s.bio, [k]: v } }));

  const summary = useMemo(() => {
    const parts: string[] = [];
    if (state.role) parts.push(`You're a ${ROLES.find((r) => r.id === state.role)?.label.toLowerCase()}.`);
    if (state.goals.length) parts.push(`Focused on ${state.goals.map((g) => GOALS.find((x) => x.id === g)?.label.toLowerCase()).filter(Boolean).join(", ")}.`);
    if (state.bio.working) parts.push(`Currently working on: ${state.bio.working}.`);
    if (state.bio.goal) parts.push(`Top goal this month: ${state.bio.goal}.`);
    if (state.bio.notes) parts.push(state.bio.notes);
    const connected = Object.keys(state.connections).filter((k) => state.connections[k]);
    if (connected.length) parts.push(`Connected: ${connected.map((c) => TOOLS.find((t) => t.id === c)?.label).join(", ")}.`);
    return parts.length ? parts.join(" ") : "Start typing and I'll begin learning who you are…";
  }, [state]);

  return (
    <>
      <StepHeader eyebrow="04 · Context" title="Tell Arvo about yourself" desc="The more we know, the smarter your assistant becomes." />
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">What are you currently working on?</Label>
            <Textarea
              rows={2} value={state.bio.working ?? ""}
              onChange={(e) => update("working", e.target.value)}
              placeholder="Launching v2 of my AI writing tool…"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">What's your biggest goal this month?</Label>
            <Textarea
              rows={2} value={state.bio.goal ?? ""}
              onChange={(e) => update("goal", e.target.value)}
              placeholder="Hit 1,000 weekly active users…"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Anything Arvo should know?</Label>
            <Textarea
              rows={3} value={state.bio.notes ?? ""}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Communication style, working hours, focus areas…"
            />
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="sticky top-6 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-md bg-primary/15 text-primary">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-medium">Arvo is learning</p>
                <p className="text-[10px] text-muted-foreground">Live AI preview</p>
              </div>
            </div>
            <div className="mt-4 rounded-lg bg-background/60 p-4 text-sm leading-relaxed text-muted-foreground min-h-[140px]">
              {summary}
            </div>
            <p className="mt-3 text-[10px] text-muted-foreground">Updates in real-time as you type.</p>
          </div>
        </div>
      </div>
    </>
  );
}

function StepWorkspace({ state, setState }: { state: OnboardingState; setState: React.Dispatch<React.SetStateAction<OnboardingState>> }) {
  const ws = state.workspace;
  const update = (patch: Partial<OnboardingState["workspace"]>) =>
    setState((s) => ({ ...s, workspace: { ...s.workspace, ...patch } }));

  return (
    <>
      <StepHeader eyebrow="05 · Workspace" title="Create your first workspace" desc="A home for your projects, notes, and AI runs." />
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-5">
          <div className="space-y-1.5">
            <Label className="text-xs">Workspace name</Label>
            <Input value={ws.name ?? ""} onChange={(e) => update({ name: e.target.value })} placeholder="Lattice AI" className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Description</Label>
            <Textarea rows={2} value={ws.description ?? ""} onChange={(e) => update({ description: e.target.value })} placeholder="Where we ship our AI products." />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Icon</Label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((i) => (
                <button key={i} onClick={() => update({ icon: i })}
                  className={`grid h-10 w-10 place-items-center rounded-lg border text-lg transition-all ${ws.icon === i ? "border-primary bg-primary/10 scale-110" : "border-border bg-card hover:border-foreground/20"}`}>
                  {i}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Start from a template</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TEMPLATES.map((t) => {
                const active = ws.template === t.id;
                return (
                  <button key={t.id} onClick={() => update({ template: t.id })}
                    className={`rounded-lg border p-3 text-left transition-all ${active ? "border-primary bg-primary/5" : "border-border bg-card hover:border-foreground/20"}`}>
                    <div className="text-lg">{t.icon}</div>
                    <p className="mt-1 text-xs font-medium">{t.label}</p>
                    <p className="text-[10px] text-muted-foreground line-clamp-2">{t.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="sticky top-6 rounded-xl border border-border bg-card overflow-hidden">
            <div className="border-b border-border bg-muted/30 p-3 text-[10px] uppercase tracking-widest text-muted-foreground">Live preview</div>
            <div className="p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-primary/30 to-primary/5 text-xl ring-1 ring-inset ring-white/10">
                  {ws.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{ws.name || "Untitled workspace"}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{ws.description || "Add a short description…"}</p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                {["Projects", "Tasks", "Knowledge", "AI Assistant"].map((s) => (
                  <div key={s} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted/40">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />{s}
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-dashed border-border p-3 text-[11px] text-muted-foreground">
                Template: <span className="text-foreground">{TEMPLATES.find((t) => t.id === ws.template)?.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export const CompleteRoute = createFileRoute("/complete" as never);
