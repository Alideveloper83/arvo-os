import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Lightbulb, ListChecks, Palette, Code2, Rocket, Sparkles, ArrowRight, Check,
  Bot, Github, Cloud, Database, FileText, Layers, Workflow, Send, Hammer,
  CircleDot, Loader2, Brain, Cpu, ExternalLink, Plus,
} from "lucide-react";

export const Route = createFileRoute("/_app/builder")({
  head: () => ({ meta: [{ title: "Builder Workspace — Arvo" }] }),
  component: BuilderPage,
});

type Stage = {
  id: string;
  name: string;
  short: string;
  icon: typeof Lightbulb;
  status: "done" | "active" | "queued";
  progress: number;
};

const stages: Stage[] = [
  { id: "idea", name: "Idea", short: "Vision & PRD", icon: Lightbulb, status: "done", progress: 100 },
  { id: "planning", name: "Planning", short: "Stories & schema", icon: ListChecks, status: "done", progress: 100 },
  { id: "design", name: "Design", short: "UI specs & prompts", icon: Palette, status: "active", progress: 64 },
  { id: "development", name: "Development", short: "Frontend, backend, AI", icon: Code2, status: "queued", progress: 0 },
  { id: "deployment", name: "Deployment", short: "Ship & monitor", icon: Rocket, status: "queued", progress: 0 },
];

const agents = [
  { name: "Product Manager", icon: Brain, color: "from-violet-500/30 to-violet-500/5", tasks: 4, status: "Idle" },
  { name: "UI/UX Designer", icon: Palette, color: "from-pink-500/30 to-pink-500/5", tasks: 3, status: "Working" },
  { name: "Frontend Engineer", icon: Layers, color: "from-blue-500/30 to-blue-500/5", tasks: 12, status: "Queued" },
  { name: "Backend Engineer", icon: Database, color: "from-emerald-500/30 to-emerald-500/5", tasks: 8, status: "Queued" },
  { name: "DevOps", icon: Cloud, color: "from-orange-500/30 to-orange-500/5", tasks: 2, status: "Idle" },
  { name: "QA", icon: Workflow, color: "from-yellow-500/30 to-yellow-500/5", tasks: 6, status: "Idle" },
];

const models = [
  { name: "Claude", role: "Architecture & long-form reasoning", tag: "anthropic" },
  { name: "GPT-5", role: "General purpose & code", tag: "openai" },
  { name: "Gemini", role: "Multimodal & research", tag: "google" },
  { name: "Lovable", role: "Full-stack web apps", tag: "lovable" },
  { name: "v0", role: "UI components", tag: "vercel" },
  { name: "Cursor", role: "Repo-aware coding", tag: "cursor" },
];

const recentRuns = [
  { stage: "Design", task: "Generate Lovable prompt for GPA dashboard", model: "Claude", status: "completed", time: "2m ago" },
  { stage: "Planning", task: "Draft database schema for university courses", model: "GPT-5", status: "completed", time: "8m ago" },
  { stage: "Idea", task: "Expand PRD with edge cases", model: "Gemini", status: "completed", time: "14m ago" },
  { stage: "Design", task: "Wireframe semester selector flow", model: "v0", status: "running", time: "now" },
];

const integrations = [
  { name: "GitHub", icon: Github, connected: true },
  { name: "Vercel", icon: Cloud, connected: true },
  { name: "Netlify", icon: Cloud, connected: false },
  { name: "Supabase", icon: Database, connected: true },
];

function BuilderPage() {
  const [active, setActive] = useState("design");
  const current = stages.find((s) => s.id === active) ?? stages[0];

  return (
    <div>
      <PageHeader
        title="Builder Workspace"
        description="Take ideas from spark to deployed product · Arvo orchestrates the agents"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[10px] gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> 2 agents running
            </Badge>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> New build
            </Button>
            <Button size="sm" className="h-8 gap-1.5 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Orchestrate
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* Project header */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/5 p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                <Hammer className="h-3 w-3" /> BUILD #042
                <span>·</span>
                <span>Started Jun 14</span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">GPA Calculator for Nigerian Universities</h2>
              <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
                A mobile-first web app that calculates CGPA across the WAEC / 4-point / 5-point grading scales used by NG universities, with semester history and PDF export.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="text-[10px]">Stage 3 of 5</Badge>
              <Badge variant="secondary" className="text-[10px]">53% complete</Badge>
            </div>
          </div>

          {/* Stage rail */}
          <div className="mt-6 grid grid-cols-5 gap-2">
            {stages.map((s, i) => {
              const isActive = s.id === active;
              return (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className={`group relative text-left rounded-xl border p-3 transition-all ${
                    isActive
                      ? "border-primary/60 bg-primary/5"
                      : "border-border bg-background/40 hover:border-foreground/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className={`grid h-7 w-7 place-items-center rounded-lg ${
                      s.status === "done" ? "bg-success/15 text-success" :
                      s.status === "active" ? "bg-primary/15 text-primary" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {s.status === "done" ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">0{i + 1}</span>
                  </div>
                  <p className="mt-2.5 text-sm font-medium">{s.name}</p>
                  <p className="text-[11px] text-muted-foreground">{s.short}</p>
                  <Progress value={s.progress} className="mt-2.5 h-1" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Main grid: stage detail + right rail */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Stage detail */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
                    <current.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium">Stage {stages.findIndex(s => s.id === active) + 1} — {current.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{current.short}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-[10px] capitalize">{current.status}</Badge>
              </div>

              {active === "idea" && (
                <StageContent
                  artifacts={[
                    { label: "Product Vision", desc: "One-paragraph north star", status: "done" },
                    { label: "Features", desc: "12 features prioritised into MVP / v2", status: "done" },
                    { label: "PRD", desc: "Drafted by PM agent (Claude)", status: "done" },
                    { label: "Roadmap", desc: "3-week build plan", status: "done" },
                  ]}
                />
              )}

              {active === "planning" && (
                <StageContent
                  artifacts={[
                    { label: "User Stories", desc: "23 stories grouped by epic", status: "done" },
                    { label: "Database Schema", desc: "users, courses, semesters, grades", status: "done" },
                    { label: "API Requirements", desc: "REST + tRPC contract", status: "done" },
                    { label: "UI Requirements", desc: "Mobile-first, dark/light, offline", status: "done" },
                  ]}
                />
              )}

              {active === "design" && (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { label: "Design Brief", desc: "Tone, palette, typography", status: "done" },
                      { label: "Lovable Prompt", desc: "Generated · 1,840 chars", status: "done" },
                      { label: "v0 Prompt", desc: "Generating component variants", status: "active" },
                      { label: "Figma Spec", desc: "Pending UI agent", status: "queued" },
                    ].map((a) => (
                      <ArtifactCard key={a.label} {...a} />
                    ))}
                  </div>

                  <div className="rounded-lg border border-border bg-muted/20 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs font-medium">Lovable Prompt — preview</span>
                      </div>
                      <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1">
                        <ExternalLink className="h-3 w-3" /> Send to Lovable
                      </Button>
                    </div>
                    <pre className="font-mono text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap">
{`Build a mobile-first GPA calculator for Nigerian universities.

Stack: React + Tailwind, dark mode default.
Routes: /, /semesters/:id, /export
Core flow:
  1. Select grading scale (4.0 / 5.0 / WAEC)
  2. Add courses (code, units, grade)
  3. Live CGPA card + per-semester breakdown
  4. Export to PDF, share link

Design: clean, Apple-inspired. Use rounded-2xl cards,
generous spacing, subtle glassmorphism on the totals card.`}
                    </pre>
                  </div>
                </div>
              )}

              {active === "development" && (
                <StageContent
                  artifacts={[
                    { label: "Frontend Tasks", desc: "Generated — 18 tasks ready to dispatch", status: "queued" },
                    { label: "Backend Tasks", desc: "Generated — 9 tasks ready to dispatch", status: "queued" },
                    { label: "AI Tasks", desc: "2 agent workflows to wire up", status: "queued" },
                  ]}
                />
              )}

              {active === "deployment" && (
                <StageContent
                  artifacts={[
                    { label: "GitHub repo", desc: "Will be created on first ship", status: "queued" },
                    { label: "Vercel project", desc: "Connected · awaiting build", status: "queued" },
                    { label: "Monitoring", desc: "Builds, errors, deploys", status: "queued" },
                  ]}
                />
              )}
            </div>

            {/* Composer */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Bot className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium">Dispatch a task</span>
                <span className="text-[10px] text-muted-foreground ml-auto">Arvo will route to the best model</span>
              </div>
              <Textarea
                placeholder="e.g. Generate a Figma-ready component spec for the semester selector…"
                className="resize-none text-sm min-h-[72px] bg-background"
              />
              <div className="mt-2.5 flex items-center justify-between">
                <div className="flex flex-wrap items-center gap-1">
                  {models.slice(0, 4).map((m) => (
                    <Badge key={m.name} variant="outline" className="text-[10px] font-mono cursor-pointer hover:bg-accent">
                      {m.name}
                    </Badge>
                  ))}
                  <Badge variant="secondary" className="text-[10px]">+2 more</Badge>
                </div>
                <Button size="sm" className="h-8 gap-1.5 text-xs">
                  <Send className="h-3 w-3" /> Dispatch
                </Button>
              </div>
            </div>
          </div>

          {/* Right rail */}
          <div className="space-y-4">
            {/* Agent system */}
            <div className="rounded-xl border border-border bg-card">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <h3 className="text-xs font-medium uppercase tracking-wider">Agent system</h3>
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="p-2 space-y-1">
                {agents.map((a) => (
                  <div key={a.name} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-accent/30 transition-colors">
                    <div className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br ${a.color}`}>
                      <a.icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">{a.name}</p>
                      <p className="text-[10px] text-muted-foreground">{a.tasks} tasks</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] h-4 px-1.5 ${a.status === "Working" ? "border-success/40 text-success" : ""}`}
                    >
                      {a.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Models */}
            <div className="rounded-xl border border-border bg-card">
              <div className="px-4 py-3 border-b border-border">
                <h3 className="text-xs font-medium uppercase tracking-wider">Connected models</h3>
              </div>
              <div className="p-3 space-y-2">
                {models.map((m) => (
                  <div key={m.name} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium">{m.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{m.role}</p>
                    </div>
                    <Badge variant="secondary" className="text-[9px] font-mono">{m.tag}</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Integrations */}
            <div className="rounded-xl border border-border bg-card">
              <div className="px-4 py-3 border-b border-border">
                <h3 className="text-xs font-medium uppercase tracking-wider">Deployment</h3>
              </div>
              <div className="p-3 grid grid-cols-2 gap-2">
                {integrations.map((i) => (
                  <div
                    key={i.name}
                    className={`rounded-lg border p-2.5 ${
                      i.connected ? "border-border bg-background" : "border-dashed border-border/60 bg-muted/20"
                    }`}
                  >
                    <i.icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <p className="mt-1.5 text-xs font-medium">{i.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {i.connected ? "Connected" : "Connect"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Activity */}
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
            <h3 className="text-sm font-medium">Activity</h3>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">View all <ArrowRight className="h-3 w-3" /></Button>
          </div>
          <div className="divide-y divide-border">
            {recentRuns.map((r, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/20 transition-colors">
                {r.status === "running" ? (
                  <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                ) : (
                  <CircleDot className="h-3.5 w-3.5 text-success" />
                )}
                <Badge variant="outline" className="text-[10px] h-5">{r.stage}</Badge>
                <p className="flex-1 text-sm truncate">{r.task}</p>
                <Avatar className="h-5 w-5">
                  <AvatarFallback className="text-[9px] bg-muted">{r.model[0]}</AvatarFallback>
                </Avatar>
                <span className="text-[10px] text-muted-foreground font-mono w-12 text-right">{r.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StageContent({ artifacts }: { artifacts: { label: string; desc: string; status: string }[] }) {
  return (
    <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
      {artifacts.map((a) => <ArtifactCard key={a.label} {...a} />)}
    </div>
  );
}

function ArtifactCard({ label, desc, status }: { label: string; desc: string; status: string }) {
  const tone =
    status === "done" ? "border-success/30 bg-success/5" :
    status === "active" ? "border-primary/40 bg-primary/5" :
    "border-border bg-background/40";
  return (
    <div className={`rounded-lg border p-3.5 ${tone}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{label}</p>
        {status === "done" && <Check className="h-3.5 w-3.5 text-success" />}
        {status === "active" && <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />}
        {status === "queued" && <CircleDot className="h-3.5 w-3.5 text-muted-foreground" />}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
    </div>
  );
}
