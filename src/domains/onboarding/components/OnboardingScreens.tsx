import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ExternalLink, Sparkles } from "lucide-react";
import { auth, onboarding } from "@/infrastructure/auth";
import { useProjectsState } from "@/domains/projects";
import type { Project } from "@/domains/projects";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { cn } from "@/shared/utils/cn";
import { ALL_TEMPLATES, getGoalsForRoles, getTemplatesForRoles, getToolsForRoles, ROLE_CONFIGS } from "../config";
import { OnboardingLayout, StepHeader, useStepState } from "./OnboardingLayout";
import { PreferenceCard, RecommendedLabel, RoleCard, SelectableCard } from "./OnboardingCards";

export function WelcomeScreen() {
  const navigate = useNavigate();
  return <OnboardingLayout step={0} onContinue={() => navigate({ to: "/onboarding/role" })}>
    <div className="mx-auto max-w-2xl py-8 text-center md:py-14">
      <p className="text-xs uppercase tracking-widest text-primary">A workspace that works your way</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">Make room for your best work.</h1>
      <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground">Tell Arvo what you do. We’ll shape your workspace around what matters most.</p>
      <div className="mx-auto mt-8 grid max-w-xl gap-3 text-left sm:grid-cols-3">
        {["A clear place to start", "Tools for your goals", "Your first project"].map((item, index) => <div key={item} className="border-t border-border px-2 py-4"><span className="text-xs text-primary">0{index + 1}</span><p className="mt-2 text-sm font-medium">{item}</p></div>)}
      </div>
    </div>
  </OnboardingLayout>;
}

export function RoleScreen() {
  const navigate = useNavigate();
  const { state, setState } = useStepState();
  const toggleRole = (id: string) => setState((current) => ({ ...current, roles: current.roles.includes(id) ? current.roles.filter((role) => role !== id) : [...current.roles, id] }));
  return <OnboardingLayout step={1} canContinue={state.roles.length > 0} onContinue={() => navigate({ to: "/onboarding/goals" })}>
    <StepHeader eyebrow="Your perspective" title="What best describes you?" description="Choose one or more. Arvo will bring together the right goals and tools." />
    <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2 lg:grid-cols-3">{ROLE_CONFIGS.map((role) => <RoleCard key={role.id} role={role} selected={state.roles.includes(role.id)} onSelect={() => toggleRole(role.id)} />)}</div>
  </OnboardingLayout>;
}

export function GoalsScreen() {
  const navigate = useNavigate();
  const { state, setState } = useStepState();
  const goals = getGoalsForRoles(state.roles);
  const toggle = (id: string) => setState((current) => ({ ...current, goals: current.goals.includes(id) ? current.goals.filter((goal) => goal !== id) : [...current.goals, id] }));
  return <OnboardingLayout step={2} canContinue={state.goals.length > 0} onContinue={() => navigate({ to: "/onboarding/connect-tools" })}>
    <StepHeader eyebrow="Your priorities" title="What are you working toward?" description="Pick the goals that matter right now. You can change direction anytime." />
    <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">{goals.map((item) => <SelectableCard key={item.id} item={item} selected={state.goals.includes(item.id)} onSelect={() => toggle(item.id)} />)}</div>
  </OnboardingLayout>;
}

export function ConnectToolsScreen() {
  const navigate = useNavigate();
  const { state, setState } = useStepState();
  const tools = getToolsForRoles(state.roles);
  const toggle = (id: string) => setState((current) => ({ ...current, tools: current.tools.includes(id) ? current.tools.filter((tool) => tool !== id) : [...current.tools, id] }));
  return <OnboardingLayout step={3} continueLabel="Continue" onContinue={() => navigate({ to: "/onboarding/project" })}>
    <StepHeader eyebrow="Your toolkit" title="Which tools are part of your work?" description="Mark what you use. Nothing will connect or sign in during setup." />
    <div className="mx-auto max-w-3xl space-y-3">{tools.map((tool) => {
      const Icon = tool.icon;
      const selected = state.tools.includes(tool.id);
      return <div key={tool.id} className="flex items-center gap-3 border-b border-border py-3">
        <button type="button" aria-pressed={selected} onClick={() => toggle(tool.id)} className={cn("grid h-10 w-10 shrink-0 place-items-center border transition-colors", selected ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground")}><Icon className="h-5 w-5" /></button>
        <button type="button" aria-pressed={selected} onClick={() => toggle(tool.id)} className="min-w-0 flex-1 text-left"><span className="block text-sm font-medium">{tool.label}</span><span className="block text-xs text-muted-foreground">{tool.description}</span></button>
        {ROLE_CONFIGS.some((role) => state.roles.includes(role.id) && role.recommendedTools.includes(tool.id)) && <RecommendedLabel selected={false} />}
        <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex"><ExternalLink className="h-3 w-3" /> Not connected</span>
        {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
      </div>;
    })}</div>
    <p className="mt-4 text-center text-xs text-muted-foreground">You can connect tools later, from your settings.</p>
  </OnboardingLayout>;
}

export function ProjectScreen() {
  const navigate = useNavigate();
  const { state, setState } = useStepState();
  const { addProject } = useProjectsState();
  const [error, setError] = useState("");
  const templates = getTemplatesForRoles(state.roles);
  const selectedTemplate = templates.find((item) => item.id === state.project.template) ?? ALL_TEMPLATES[0];
  const updateProject = (patch: Partial<typeof state.project>) => setState((current) => ({ ...current, project: { ...current.project, ...patch } }));
  const createFirstProject = () => {
    if (state.project.name.trim().length < 2) { setError("Enter a project name with at least two characters."); return; }
    const projectId = state.project.id ?? `p-${Date.now()}`;
    const project: Project = {
      id: projectId,
      name: state.project.name.trim(),
      description: state.project.description.trim() || "No description yet.",
      progress: 0,
      status: "planning",
      health: "healthy",
      updatedAt: "just now",
      lastOpened: "just now",
      lastAiActivity: "Arvo is preparing your workspace…",
      aiActive: false,
      tasks: { total: 0, done: 0 },
      icon: state.project.icon || selectedTemplate.icon,
      category: state.roles[0] ?? "personal",
      velocity: 0,
      stage: "Discovery",
      currentTask: "Define scope",
      resumeAction: "Continue setup",
    };
    addProject(project);
    updateProject({ id: projectId });
    setError("");
    navigate({ to: "/onboarding/ai-setup" });
  };
  return <OnboardingLayout step={4} canContinue={state.project.name.trim().length >= 2} onContinue={createFirstProject}>
    <StepHeader eyebrow="A place to begin" title="Create your first project" description="Start with a name and a template. You can adjust everything later." />
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2"><Label htmlFor="onboarding-project-name">Project name</Label><Input id="onboarding-project-name" autoComplete="off" value={state.project.name} onChange={(event) => { updateProject({ name: event.target.value }); setError(""); }} placeholder="e.g. Product launch" aria-invalid={!!error} />{error && <p className="text-xs text-destructive">{error}</p>}</div>
      <div className="space-y-2"><Label htmlFor="onboarding-project-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label><Textarea id="onboarding-project-description" value={state.project.description} onChange={(event) => updateProject({ description: event.target.value })} placeholder="What would you like to make progress on?" className="min-h-24 resize-y" /></div>
      <div><Label className="mb-3 block">Choose a starting point</Label><div className="grid gap-3 sm:grid-cols-2">{templates.map((item) => <SelectableCard key={item.id} item={item} selected={state.project.template === item.id} onSelect={() => updateProject({ template: item.id, icon: item.icon })} />)}</div></div>
    </div>
  </OnboardingLayout>;
}

const preferences = [
  { id: "fast", label: "Fast", description: "Quick responses for lightweight tasks.", icon: "⚡" },
  { id: "balanced", label: "Balanced", description: "A thoughtful mix of speed and detail.", icon: "◒" },
  { id: "quality", label: "Quality first", description: "More depth for important work.", icon: "✦" },
] as const;

export function AiSetupScreen() {
  const navigate = useNavigate();
  const { state, setState } = useStepState();
  return <OnboardingLayout step={5} onContinue={() => navigate({ to: "/onboarding/complete" })}>
    <StepHeader eyebrow="Your AI pace" title="How should Arvo work with you?" description="Choose a default. You can change it for any conversation." />
    <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-3">{preferences.map((preference) => <PreferenceCard key={preference.id} {...preference} selected={state.aiPreference === preference.id} onSelect={() => setState((current) => ({ ...current, aiPreference: preference.id }))} />)}</div>
    <div className="mx-auto mt-6 flex max-w-3xl items-center gap-3 border-t border-border pt-5 text-sm text-muted-foreground"><Sparkles className="h-4 w-4 shrink-0 text-primary" /><span>{state.project.name ? `${state.project.name} is ready for your first session.` : "Your workspace is ready for your first session."}</span></div>
  </OnboardingLayout>;
}

export function OnboardingCompleteScreen() {
  const navigate = useNavigate();
  const { state } = useStepState();
  const [finishing, setFinishing] = useState(false);
  const finish = () => {
    if (finishing) return;
    setFinishing(true);
    onboarding.set(state);
    auth.markOnboarded();
    navigate({ to: "/home" });
  };
  return <OnboardingLayout step={6}>
    <div className="mx-auto max-w-xl py-10 text-center md:py-16">
      <div className="mx-auto grid h-14 w-14 place-items-center border border-primary/30 bg-primary/10 text-primary"><Check className="h-7 w-7" /></div>
      <p className="mt-7 text-xs uppercase tracking-widest text-primary">Setup complete</p>
      <h1 className="mt-3 text-3xl font-semibold">Your workspace is ready.</h1>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">{state.project.name ? `${state.project.name} is waiting for you.` : "Step into Arvo and make your next move."}</p>
      <Button className="mt-8 gap-2" onClick={finish} disabled={finishing}>Go to Home <Sparkles className="h-4 w-4" /></Button>
    </div>
  </OnboardingLayout>;
}