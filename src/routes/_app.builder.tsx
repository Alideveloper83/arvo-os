import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { toast } from "sonner";
import { usePersistedState } from "@/hooks/use-persisted-state";
import {
  Lightbulb, ListChecks, Palette, Code2, Rocket, Sparkles, ArrowRight, Check,
  Github, Cloud, Database, FileText, Send, Hammer, Loader2, Brain, Cpu,
  Play, Pause, Download, Plus, Zap, Activity, Target, AlertTriangle,
  ShieldCheck, Layers, GitBranch, Boxes, Wand2, ChevronRight, Copy, Eye,
  RefreshCw, MoreHorizontal, TerminalSquare, BookOpen, Bug, ServerCog,
  FlaskConical, Command, CornerDownLeft, Radio, Bot, Figma,
  CircleDot, ClipboardList, Waves, X, Bookmark, Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/builder")({
  head: () => ({
    meta: [
      { title: "Builder — Arvo" },
      { name: "description", content: "Mission control for building software with AI agents." },
    ],
  }),
  component: BuilderPage,
});

/* ────────────────────────────────  DATA  ──────────────────────────────── */

type StageId = "idea" | "planning" | "design" | "development" | "testing" | "deployment" | "monitoring";
type StageStatus = "done" | "active" | "queued";

type Stage = {
  id: StageId;
  name: string;
  short: string;
  icon: typeof Lightbulb;
  status: StageStatus;
  progress: number;
  owner: string;
  task: string;
  artifacts: number;
};

const stages: Stage[] = [
  { id: "idea", name: "Idea", short: "Vision & PRD", icon: Lightbulb, status: "done", progress: 100, owner: "PM Agent", task: "Locked scope", artifacts: 4 },
  { id: "planning", name: "Planning", short: "Stories & schema", icon: ListChecks, status: "done", progress: 100, owner: "PM Agent", task: "Roadmap approved", artifacts: 6 },
  { id: "design", name: "Design", short: "UI specs & prompts", icon: Palette, status: "active", progress: 64, owner: "UI/UX Agent", task: "Drafting v0 component variants", artifacts: 5 },
  { id: "development", name: "Development", short: "Frontend, backend, AI", icon: Code2, status: "queued", progress: 0, owner: "FE Agent", task: "Awaiting design lock", artifacts: 0 },
  { id: "testing", name: "Testing", short: "QA & coverage", icon: FlaskConical, status: "queued", progress: 0, owner: "QA Agent", task: "—", artifacts: 0 },
  { id: "deployment", name: "Deployment", short: "Ship to production", icon: Rocket, status: "queued", progress: 0, owner: "DevOps", task: "—", artifacts: 0 },
  { id: "monitoring", name: "Monitoring", short: "Health & telemetry", icon: Activity, status: "queued", progress: 0, owner: "SRE Agent", task: "—", artifacts: 0 },
];

type AgentStatus = "thinking" | "working" | "waiting" | "blocked" | "completed" | "idle";

const agentTone: Record<AgentStatus, string> = {
  thinking: "text-violet-400 border-violet-400/30 bg-violet-400/10",
  working: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  waiting: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  blocked: "text-red-400 border-red-400/30 bg-red-400/10",
  completed: "text-sky-400 border-sky-400/30 bg-sky-400/10",
  idle: "text-muted-foreground border-border bg-muted/40",
};

const agents: {
  name: string; role: string; icon: typeof Brain; status: AgentStatus;
  objective: string; task: string; progress: number;
}[] = [
  { name: "Product Manager", role: "PM", icon: Brain, status: "completed", objective: "Ship v1 GPA calculator", task: "Approved MVP scope", progress: 100 },
  { name: "Research Agent", role: "RSCH", icon: BookOpen, status: "completed", objective: "Benchmark NG universities", task: "Mapped 6 grading scales", progress: 100 },
  { name: "UI/UX Designer", role: "UX", icon: Palette, status: "working", objective: "Design system + flows", task: "Semester selector variants", progress: 64 },
  { name: "Frontend Engineer", role: "FE", icon: Layers, status: "waiting", objective: "Implement React shell", task: "Waiting on design lock", progress: 0 },
  { name: "Backend Engineer", role: "BE", icon: ServerCog, status: "thinking", objective: "API contract", task: "Drafting tRPC router", progress: 22 },
  { name: "Database Engineer", role: "DB", icon: Database, status: "completed", objective: "Schema for grades", task: "Migrations generated", progress: 100 },
  { name: "QA Engineer", role: "QA", icon: Bug, status: "idle", objective: "Coverage plan", task: "—", progress: 0 },
  { name: "DevOps", role: "OPS", icon: Cloud, status: "idle", objective: "CI/CD + preview", task: "—", progress: 0 },
  { name: "Docs Agent", role: "DOC", icon: FileText, status: "waiting", objective: "README + user guide", task: "Waiting for feature freeze", progress: 12 },
];

const models = [
  { name: "Auto", tag: "arvo", hint: "Arvo picks the best model" },
  { name: "Claude", tag: "anthropic", hint: "Long-form reasoning" },
  { name: "GPT-5", tag: "openai", hint: "General purpose" },
  { name: "Gemini", tag: "google", hint: "Multimodal" },
  { name: "Lovable", tag: "lovable", hint: "Full-stack web" },
  { name: "Cursor", tag: "cursor", hint: "Repo-aware coding" },
  { name: "DeepSeek", tag: "deepseek", hint: "Cost-efficient code" },
];

const artifacts: Record<StageId, { name: string; kind: string; updated: string; version: string; status: "ready" | "draft" | "generating" }[]> = {
  idea: [
    { name: "Product Vision", kind: "Doc", updated: "2d", version: "v1.2", status: "ready" },
    { name: "PRD", kind: "Doc", updated: "2d", version: "v1.0", status: "ready" },
    { name: "Feature Priorities", kind: "List", updated: "2d", version: "v1.1", status: "ready" },
    { name: "Roadmap", kind: "Timeline", updated: "1d", version: "v1.0", status: "ready" },
  ],
  planning: [
    { name: "User Stories", kind: "List", updated: "1d", version: "v1.3", status: "ready" },
    { name: "Database Schema", kind: "SQL", updated: "18h", version: "v2.0", status: "ready" },
    { name: "API Contract", kind: "OpenAPI", updated: "12h", version: "v1.1", status: "ready" },
    { name: "UI Requirements", kind: "Doc", updated: "10h", version: "v1.0", status: "ready" },
  ],
  design: [
    { name: "Design Brief", kind: "Doc", updated: "3h", version: "v1.0", status: "ready" },
    { name: "Lovable Prompt", kind: "Prompt", updated: "42m", version: "v2.1", status: "ready" },
    { name: "v0 Prompt", kind: "Prompt", updated: "8m", version: "v0.4", status: "generating" },
    { name: "Figma Spec", kind: "Figma", updated: "—", version: "—", status: "draft" },
    { name: "Brand Guidelines", kind: "Doc", updated: "1d", version: "v1.0", status: "ready" },
  ],
  development: [],
  testing: [],
  deployment: [],
  monitoring: [],
};

const activity = [
  { time: "10:42", agent: "UI Agent", text: "Completed Design Brief", tone: "completed" as AgentStatus },
  { time: "10:31", agent: "Research Agent", text: "Found 18 competitors, extracted 12 insights", tone: "completed" as AgentStatus },
  { time: "10:15", agent: "PM Agent", text: "Updated roadmap — moved auth to v1.1", tone: "completed" as AgentStatus },
  { time: "09:58", agent: "Backend Agent", text: "Generated database schema (7 tables)", tone: "completed" as AgentStatus },
  { time: "09:41", agent: "UX Agent", text: "Started v0 component generation", tone: "working" as AgentStatus },
  { time: "09:22", agent: "PM Agent", text: "Locked MVP scope", tone: "completed" as AgentStatus },
];

const memory = [
  { label: "Requirements", count: 23, icon: ClipboardList },
  { label: "Architecture Decisions", count: 6, icon: Boxes },
  { label: "User Decisions", count: 14, icon: Target },
  { label: "Prompts", count: 41, icon: Wand2 },
  { label: "Generated Assets", count: 128, icon: Layers },
  { label: "Risks", count: 3, icon: AlertTriangle },
];

const tools = [
  { name: "GitHub", icon: Github, status: "connected", meta: "main · 42 commits" },
  { name: "Vercel", icon: Cloud, status: "connected", meta: "Preview · 2m ago" },
  { name: "Supabase", icon: Database, status: "connected", meta: "prod · healthy" },
  { name: "Figma", icon: Figma, status: "connected", meta: "1 file synced" },
  { name: "Linear", icon: GitBranch, status: "disconnected", meta: "Connect" },
  { name: "Cloudflare", icon: Cloud, status: "disconnected", meta: "Connect" },
];

const health = [
  { label: "Architecture", value: 92 },
  { label: "Frontend", value: 81 },
  { label: "Backend", value: 88 },
  { label: "Testing", value: 43 },
  { label: "Performance", value: 90 },
  { label: "Accessibility", value: 79 },
  { label: "Documentation", value: 65 },
];

/* ────────────────────────────────  PAGE  ──────────────────────────────── */

const initialRecos = [
  { id: "r1", text: "Approve **Design Brief** to unlock frontend agents.", saved: false },
  { id: "r2", text: "Consider adding **offline mode** — 62% of users have unstable connectivity.", saved: false },
  { id: "r3", text: "Generate **test plan** before Stage 4.", saved: false },
];

function routeExplanation(prompt: string, chosen: string): { model: string; why: string } {
  const p = prompt.toLowerCase();
  const auto = chosen === "Auto";
  if (auto && (p.includes("ui") || p.includes("design") || p.includes("screen"))) return { model: "Lovable", why: "UI task detected — Lovable is best for full-stack React interfaces." };
  if (auto && (p.includes("code") || p.includes("bug") || p.includes("refactor"))) return { model: "Cursor", why: "Repo-aware coding task — Cursor has full-context tooling." };
  if (auto && (p.includes("research") || p.includes("competitor"))) return { model: "Gemini", why: "Broad research — Gemini's multimodal + long context is optimal." };
  if (auto && (p.includes("plan") || p.includes("roadmap") || p.includes("prd"))) return { model: "Claude", why: "Planning task — Claude excels at long-form reasoning." };
  if (auto) return { model: "GPT-5", why: "General purpose — GPT-5 chosen as default." };
  return { model: chosen, why: `You selected ${chosen} directly.` };
}

export function BuilderPage() {
  const [active, setActive] = useState<StageId>("design");
  const [selectedModel, setSelectedModel] = useState("Auto");
  const [paused, setPaused] = usePersistedState("arvo:builder:paused", false);
  const [prompt, setPrompt] = useState("");

  // Live state (in-memory)
  const [stagesState, setStagesState] = useState(stages);
  const [agentsState, setAgentsState] = useState(agents);
  const [activityState, setActivityState] = useState(activity);
  const [toolsState, setToolsState] = usePersistedState("arvo:builder:tools", tools);
  const [recos, setRecos] = useState(initialRecos);
  const [savedRecos, setSavedRecos] = useState<typeof initialRecos>([]);

  // Dialog states
  const [exportOpen, setExportOpen] = useState(false);
  const [newBuildOpen, setNewBuildOpen] = useState(false);
  const [orchestrating, setOrchestrating] = useState(false);
  const [routing, setRouting] = useState<{ model: string; why: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [artifactPreview, setArtifactPreview] = useState<{ name: string; kind: string; body: string } | null>(null);
  const [memoryOpen, setMemoryOpen] = useState<string | null>(null);

  const current = stagesState.find((s) => s.id === active)!;
  const overall = Math.round(stagesState.reduce((a, s) => a + s.progress, 0) / stagesState.length);
  const overallHealth = Math.round(health.reduce((a, h) => a + h.value, 0) / health.length);
  const running = agentsState.filter((a) => a.status === "working" || a.status === "thinking").length;

  // Live agent simulation — ticks while not paused
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setAgentsState((prev) => prev.map((a) => {
        if (a.status === "working" || a.status === "thinking") {
          const bump = Math.random() * 3;
          const next = Math.min(100, a.progress + bump);
          if (next >= 100) return { ...a, progress: 100, status: "completed" as AgentStatus };
          return { ...a, progress: next };
        }
        return a;
      }));
    }, 1400);
    return () => clearInterval(t);
  }, [paused]);

  // Orchestrate: kick idle/waiting agents into activity
  const orchestrate = () => {
    setOrchestrating(true);
    setPaused(false);
    setAgentsState((prev) => prev.map((a) => a.status === "idle" || a.status === "waiting"
      ? { ...a, status: "thinking" as AgentStatus, task: "Warming up…", progress: Math.max(5, a.progress) }
      : a));
    setActivityState((prev) => [{ time: new Date().toTimeString().slice(0, 5), agent: "Orchestrator", text: "Kicked off orchestration across 9 agents", tone: "working" as AgentStatus }, ...prev]);
    toast.success("Orchestration started — 9 agents activated");
    setTimeout(() => setOrchestrating(false), 1600);
  };

  // Keyboard: arrow keys navigate stages
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA";
      if (!inField && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const i = stagesState.findIndex((s) => s.id === active);
        const next = e.key === "ArrowRight" ? Math.min(i + 1, stagesState.length - 1) : Math.max(i - 1, 0);
        setActive(stagesState[next].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, stagesState]);

  const runQuickAction = (label: string) => {
    setBusy(label);
    setTimeout(() => {
      setBusy(null);
      const now = new Date().toTimeString().slice(0, 5);
      if (label === "Deploy") {
        setActivityState((p) => [{ time: now, agent: "DevOps", text: "Deployed preview build to Vercel", tone: "completed" as AgentStatus }, ...p]);
        toast.success("Deployment queued — preview URL will be ready in ~90s");
      } else if (label === "Snapshot") {
        toast.success("Snapshot saved to Build Memory");
      } else if (label === "Regenerate") {
        toast.success("Regenerating current stage artifacts…");
      } else if (label === "Share") {
        toast.success("Share link copied to clipboard");
      }
    }, 700);
  };

  const routeTask = () => {
    if (!prompt.trim()) { toast.error("Enter a task first"); return; }
    const r = routeExplanation(prompt, selectedModel);
    setRouting(r);
    const now = new Date().toTimeString().slice(0, 5);
    setActivityState((p) => [{ time: now, agent: r.model, text: `Routed: "${prompt.slice(0, 60)}${prompt.length > 60 ? "…" : ""}"`, tone: "working" as AgentStatus }, ...p]);
    toast.success(`Routed to ${r.model}`);
    setPrompt("");
  };

  return (
    <TooltipProvider delayDuration={200}>
      <PageHeader
        title="Builder"
        description="Mission control · from idea to production"
        actions={
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="h-7 gap-1.5 pl-2 pr-2.5 text-[10px] font-mono">
              <span className="relative flex h-1.5 w-1.5">
                {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
                <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", paused ? "bg-amber-400" : "bg-emerald-400")} />
              </span>
              {paused ? "Paused" : `${running} agents running`}
            </Badge>
            <Separator orientation="vertical" className="h-5 mx-1" />
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs" onClick={() => {
              setPaused(!paused);
              toast(paused ? "Resumed all agents" : "Paused all agents");
            }}>
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => setNewBuildOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Build
            </Button>
            <Button size="sm" className="h-8 gap-1.5 text-xs bg-gradient-to-br from-primary to-primary/70" onClick={orchestrate} disabled={orchestrating}>
              {orchestrating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Orchestrate
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-5 max-w-[1600px]">
        {/* ══ 1. BUILD HEADER ══ */}
        <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/[0.06] p-6">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative flex items-start justify-between gap-6 flex-wrap">
            <div className="min-w-0 max-w-2xl">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                <Hammer className="h-3 w-3" /> BUILD #042
                <span className="opacity-40">·</span>
                <span>Started Jun 14</span>
                <span className="opacity-40">·</span>
                <span>ETA 18 min</span>
              </div>
              <h1 className="mt-2.5 text-[26px] font-semibold tracking-tight leading-tight">
                GPA Calculator for Nigerian Universities
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                A mobile-first web app that calculates CGPA across the WAEC / 4-point / 5-point grading scales used by NG universities, with semester history and PDF export.
              </p>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-4 gap-px rounded-xl overflow-hidden bg-border/60 min-w-[440px]">
              <Kpi label="Completion" value={`${overall}%`} accent />
              <Kpi label="Stage" value={current.name} sub={`${stagesState.findIndex(s => s.id === active) + 1}/${stagesState.length}`} />
              <Kpi label="Health" value={`${overallHealth}%`} tone="success" />
              <Kpi label="ETA" value={paused ? "—" : "18m"} sub={paused ? "paused" : "on track"} />
            </div>
          </div>

          {/* Overall bar */}
          <div className="relative mt-5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
              <span>Overall progress</span>
              <span>{overall}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted/60 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary via-primary/80 to-primary/40 rounded-full transition-all" style={{ width: `${overall}%` }} />
            </div>
          </div>
        </section>

        {/* ══ 2. AI BUILD INTELLIGENCE ══ */}
        <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.04] via-transparent to-transparent p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="grid h-6 w-6 place-items-center rounded-md bg-primary/15 text-primary">
              <Sparkles className="h-3 w-3" />
            </div>
            <h2 className="text-xs font-medium uppercase tracking-widest">AI Build Intelligence</h2>
            <Badge variant="outline" className="ml-auto text-[10px] gap-1 border-primary/30 text-primary">
              <Radio className="h-2.5 w-2.5" /> Live
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Intel icon={Layers} label="Current stage" value={current.name} sub={`Owned by ${current.owner}`} onClick={() => setActive(current.id)} />
            <Intel icon={AlertTriangle} label="Bottleneck" value="Waiting for UI approval" sub="Design brief · 12m idle" tone="warning" onClick={() => setActive("design")} />
            <Intel icon={Zap} label="Suggested next action" value="Approve Design Brief" sub="Unblocks 3 agents" tone="primary" cta
              onClick={() => {
                setActive("design");
                setStagesState(prev => prev.map(s => s.id === "design" ? { ...s, progress: 100, status: "done" } : s));
                setAgentsState(prev => prev.map(a => a.status === "waiting" ? { ...a, status: "working", task: "Design brief unlocked" } : a));
                toast.success("Design Brief approved — 3 agents unblocked");
              }} />
            <Intel icon={ShieldCheck} label="Confidence" value="94%" sub="High · scope stable" tone="success" />
          </div>
        </section>

        {/* ══ 3. PRODUCT PIPELINE ══ */}
        <section className="rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
            <div className="flex items-center gap-2">
              <Waves className="h-3.5 w-3.5 text-muted-foreground" />
              <h2 className="text-xs font-medium uppercase tracking-widest">Product pipeline</h2>
              <span className="text-[10px] text-muted-foreground font-mono ml-1">← → to navigate</span>
            </div>
            <Badge variant="secondary" className="text-[10px]">{stagesState.filter(s => s.status === "done").length} of {stagesState.length} complete</Badge>
          </div>

          <div className="relative p-5">
            {/* Flow line */}
            <div className="absolute top-1/2 left-8 right-8 h-px bg-gradient-to-r from-transparent via-border to-transparent -translate-y-1/2 pointer-events-none" />
            <div className="relative grid grid-cols-7 gap-2">
              {stagesState.map((s, i) => {
                const isActive = s.id === active;
                const isDone = s.status === "done";
                return (
                  <button
                    key={s.id}
                    onClick={() => setActive(s.id)}
                    className={cn(
                      "group relative rounded-xl border p-3 text-left transition-all",
                      isActive && "border-primary/60 bg-primary/[0.06] shadow-[0_0_0_1px_var(--color-primary)]/20",
                      !isActive && isDone && "border-border bg-background/60 opacity-70 hover:opacity-100",
                      !isActive && !isDone && "border-dashed border-border bg-background/40 opacity-60 hover:opacity-100",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className={cn(
                        "grid h-7 w-7 place-items-center rounded-lg transition-colors",
                        isDone && "bg-emerald-500/15 text-emerald-400",
                        isActive && "bg-primary/20 text-primary",
                        !isActive && !isDone && "bg-muted text-muted-foreground",
                      )}>
                        {isDone ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                      </div>
                      <span className="font-mono text-[9px] text-muted-foreground">0{i + 1}</span>
                    </div>
                    <p className="mt-2.5 text-[13px] font-medium leading-tight">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{s.short}</p>
                    {isActive && (
                      <div className="mt-2 space-y-1.5">
                        <Progress value={s.progress} className="h-1" />
                        <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                          {!paused && <Loader2 className="h-2.5 w-2.5 animate-spin text-primary shrink-0" />}
                          {s.task}
                        </p>
                      </div>
                    )}
                    {i < stagesState.length - 1 && (
                      <ChevronRight className="absolute top-1/2 -right-2.5 h-3 w-3 -translate-y-1/2 text-border" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══ MAIN GRID: STAGE WORKSPACE + RIGHT SIDEBAR ══ */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
          <div className="space-y-5 min-w-0">
            {/* ══ 4. CURRENT STAGE WORKSPACE ══ */}
            <section className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-gradient-to-r from-primary/[0.03] to-transparent">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
                    <current.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Stage {stagesState.findIndex(s => s.id === active) + 1}</span>
                      <span className="text-muted-foreground">·</span>
                      <h3 className="text-sm font-semibold">{current.name}</h3>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{current.owner} · {current.task}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">{current.progress}%</Badge>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => toast("Stage options — coming soon")}>
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="p-4">
                {artifacts[active].length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {artifacts[active].map((a) => (
                      <ArtifactRow key={a.name} {...a}
                        onAction={(action) => {
                          if (action === "Preview") setArtifactPreview({ name: a.name, kind: a.kind, body: `# ${a.name}\n\nType: ${a.kind}\nVersion: ${a.version}\n\n_Mock preview — this would render the real artifact._` });
                          else if (action === "Copy") { navigator.clipboard?.writeText(a.name); toast.success(`Copied ${a.name}`); }
                          else if (action === "Regenerate") toast.success(`Regenerating ${a.name}…`);
                          else if (action === "Send to AI") toast.success(`Sent ${a.name} to AI Router`);
                          else if (action === "Export") toast.success(`Exporting ${a.name}`);
                          else if (action === "History") toast(`Version history for ${a.name}`);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="py-14 text-center">
                    <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted/60 text-muted-foreground">
                      <current.icon className="h-4 w-4" />
                    </div>
                    <p className="mt-3 text-sm font-medium">Waiting to start</p>
                    <p className="mt-1 text-xs text-muted-foreground">This stage will unlock once {stagesState[stagesState.findIndex(s => s.id === active) - 1]?.name ?? "the previous stage"} completes.</p>
                  </div>
                )}
              </div>
            </section>

            {/* ══ 6. AI ROUTER ══ */}
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-3.5 w-3.5 text-primary" />
                  <h3 className="text-xs font-medium uppercase tracking-widest">AI Router</h3>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
                  <Command className="h-2.5 w-2.5" /> + <CornerDownLeft className="h-2.5 w-2.5" /> to run
                </span>
              </div>
              <div className="p-4">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); routeTask(); } }}
                  placeholder="Describe what you need. Example: Generate a responsive onboarding flow for first-time users using our design system."
                  className="resize-none text-sm min-h-[84px] bg-background border-border/60 focus-visible:ring-primary/20"
                />
                <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex flex-wrap items-center gap-1">
                    {models.map((m) => {
                      const sel = m.name === selectedModel;
                      return (
                        <Tooltip key={m.name}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => setSelectedModel(m.name)}
                              className={cn(
                                "h-7 rounded-md px-2.5 text-[11px] font-mono border transition-all",
                                sel ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-background hover:border-foreground/20 text-muted-foreground",
                                m.name === "Auto" && sel && "bg-gradient-to-r from-primary/15 to-primary/5",
                              )}
                            >
                              {m.name === "Auto" && <Sparkles className="inline h-2.5 w-2.5 mr-1 -mt-0.5" />}
                              {m.name}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-[10px]">{m.hint}</TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={routeTask}>
                    <Send className="h-3 w-3" /> Route task
                  </Button>
                </div>
                {routing && (
                  <div className="mt-3 rounded-lg border border-primary/30 bg-primary/[0.04] p-3 flex items-start gap-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium">Routed to <span className="text-primary">{routing.model}</span></p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{routing.why}</p>
                    </div>
                    <button onClick={() => setRouting(null)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* ══ 5. AI ORCHESTRA ══ */}
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-medium uppercase tracking-widest">AI Orchestra</h3>
                  <Badge variant="secondary" className="text-[10px]">{agentsState.length} agents</Badge>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => toast("Agent library — coming soon")}>
                  <Bot className="h-3 w-3" /> Add agent
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border/60">
                {agentsState.map((a) => <AgentCell key={a.name} agent={a} />)}
              </div>
            </section>

            {/* ══ 8. ACTIVITY FEED ══ */}
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <TerminalSquare className="h-3.5 w-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-medium uppercase tracking-widest">Activity</h3>
                  <Badge variant="secondary" className="text-[10px]">{activityState.length}</Badge>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => toast("Full activity log — coming soon")}>
                  Full log <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
              <div className="divide-y divide-border max-h-80 overflow-y-auto">
                {activityState.map((e, i) => (
                  <ContextMenu key={i}>
                    <ContextMenuTrigger asChild>
                      <div className="flex items-center gap-3 px-5 py-2.5 hover:bg-accent/20 transition-colors min-w-0">
                        <span className="font-mono text-[10px] text-muted-foreground w-10 shrink-0">{e.time}</span>
                        <div className={cn("h-1.5 w-1.5 rounded-full shrink-0", agentTone[e.tone].split(" ").find(c => c.startsWith("bg-")))} />
                        <Badge variant="outline" className="text-[10px] h-5 font-mono shrink-0">{e.agent}</Badge>
                        <p className="flex-1 text-xs truncate text-foreground/90">{e.text}</p>
                      </div>
                    </ContextMenuTrigger>
                    <ContextMenuContent className="w-48">
                      <ContextMenuItem onClick={() => toast(`Details for ${e.agent}`)}><Eye className="mr-2 h-3.5 w-3.5" /><span className="text-xs">View details</span></ContextMenuItem>
                      <ContextMenuItem onClick={() => toast(`Opening artifact for ${e.agent}`)}><FileText className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open related artifact</span></ContextMenuItem>
                      <ContextMenuItem onClick={() => { navigator.clipboard?.writeText(`${e.time} ${e.agent}: ${e.text}`); toast.success("Log copied"); }}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Copy log</span></ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem onClick={() => toast.success(`Retrying ${e.agent}`)}><RefreshCw className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Retry task</span></ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                ))}
              </div>
            </section>

            {/* ══ 11. BUILD HEALTH ══ */}
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-medium uppercase tracking-widest">Build health</h3>
                </div>
                <Badge variant="secondary" className="text-[10px] gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Overall {overallHealth}%
                </Badge>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                {health.map((h) => (
                  <div key={h.label} className="flex items-center gap-3">
                    <span className="text-xs w-32 shrink-0 text-foreground/80">{h.label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-muted/60 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          h.value >= 80 ? "bg-emerald-400" : h.value >= 60 ? "bg-amber-400" : "bg-red-400",
                        )}
                        style={{ width: `${h.value}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground w-9 text-right">{h.value}%</span>
                  </div>
                ))}
              </div>
              <div className="px-5 pb-4">
                <div className="rounded-lg border border-amber-400/30 bg-amber-400/[0.06] p-3 flex items-start gap-2.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium">Testing coverage below threshold</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">QA agent recommends generating unit tests for the grade calculator before merging.</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-6 text-[10px] shrink-0" onClick={() => {
                    setAgentsState(prev => prev.map(a => a.role === "QA" ? { ...a, status: "working", task: "Generating unit tests", progress: 20 } : a));
                    toast.success("QA Agent generating tests");
                  }}>Fix</Button>
                </div>
              </div>
            </section>
          </div>

          {/* ══ 12. RIGHT SIDEBAR ══ */}
          <aside className="space-y-4">
            <SidePanel title="AI Recommendations" icon={Sparkles}>
              <div className="space-y-0.5">
                {recos.map(r => (
                  <div key={r.id} className="group rounded-md px-2.5 py-2 hover:bg-accent/40 transition-colors">
                    <div className="flex items-start gap-2">
                      <ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />
                      <p className="flex-1 text-[11px] leading-relaxed text-muted-foreground"
                        dangerouslySetInnerHTML={{ __html: r.text.replace(/\*\*(.+?)\*\*/g, '<b class="text-foreground">$1</b>') }} />
                    </div>
                    <div className="mt-1.5 pl-5 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="text-[10px] text-primary hover:underline" onClick={() => {
                        setRecos(recos.filter(x => x.id !== r.id));
                        setActivityState(prev => [{ time: new Date().toTimeString().slice(0,5), agent: "Orchestrator", text: `Accepted: ${r.text.replace(/\*\*/g,"")}`, tone: "completed" as AgentStatus }, ...prev]);
                        toast.success("Recommendation accepted");
                      }}>Accept</button>
                      <button className="text-[10px] text-muted-foreground hover:text-foreground" onClick={() => {
                        setSavedRecos([...savedRecos, r]);
                        setRecos(recos.filter(x => x.id !== r.id));
                        toast("Saved for later");
                      }}>Save</button>
                      <button className="text-[10px] text-muted-foreground hover:text-destructive" onClick={() => {
                        setRecos(recos.filter(x => x.id !== r.id));
                        toast("Dismissed");
                      }}>Dismiss</button>
                    </div>
                  </div>
                ))}
                {recos.length === 0 && (
                  <p className="px-2.5 py-3 text-[11px] text-muted-foreground">
                    {savedRecos.length > 0 ? `${savedRecos.length} saved for later.` : "All caught up."}
                  </p>
                )}
              </div>
            </SidePanel>

            <SidePanel title="Build Memory" icon={Brain}>
              <div className="grid grid-cols-2 gap-1.5">
                {memory.map((m) => (
                  <button key={m.label} onClick={() => setMemoryOpen(m.label)} className="text-left rounded-lg border border-border bg-background/60 p-2.5 hover:border-foreground/20 transition-colors">
                    <m.icon className="h-3 w-3 text-muted-foreground" />
                    <p className="mt-1.5 text-[11px] font-medium leading-tight">{m.label}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">{m.count}</p>
                  </button>
                ))}
              </div>
            </SidePanel>

            <SidePanel title="Connected Tools" icon={Boxes}>
              <div className="space-y-1">
                {toolsState.map((t) => {
                  const Icon = t.icon;
                  const connected = t.status === "connected";
                  return (
                    <div key={t.name} className="group flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-accent/30">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium leading-tight">{t.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{connected ? t.meta : "Not connected"}</p>
                      </div>
                      <button
                        onClick={() => {
                          setToolsState(toolsState.map(x => x.name === t.name
                            ? { ...x, status: connected ? "disconnected" : "connected", meta: connected ? "Connect" : `Connected · just now` }
                            : x));
                          toast(connected ? `Disconnected ${t.name}` : `Connected ${t.name}`);
                        }}
                        className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground transition-opacity">
                        {connected ? "Disconnect" : "Connect"}
                      </button>
                      <span className={cn(
                        "h-1.5 w-1.5 rounded-full shrink-0",
                        connected ? "bg-emerald-400" : "bg-muted-foreground/40"
                      )} />
                    </div>
                  );
                })}
              </div>
            </SidePanel>

            <SidePanel title="Quick Actions" icon={Zap}>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { l: "Regenerate", i: RefreshCw },
                  { l: "Snapshot", i: GitBranch },
                  { l: "Share", i: ArrowRight },
                  { l: "Deploy", i: Rocket },
                ].map((q) => (
                  <button key={q.l} onClick={() => runQuickAction(q.l)} disabled={busy === q.l}
                    className="flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2 py-1.5 text-[11px] hover:border-foreground/20 disabled:opacity-60">
                    {busy === q.l ? <Loader2 className="h-3 w-3 animate-spin text-primary" /> : <q.i className="h-3 w-3 text-muted-foreground" />} {q.l}
                  </button>
                ))}
              </div>
            </SidePanel>
          </aside>
        </div>
      </div>

      {/* ═══════════════════ DIALOGS ═══════════════════ */}
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <NewBuildDialog open={newBuildOpen} onOpenChange={setNewBuildOpen}
        onCreate={(name) => {
          toast.success(`Build "${name}" created`);
          setStagesState(stages.map((s, i) => ({ ...s, status: i === 0 ? "active" : "queued", progress: i === 0 ? 5 : 0 })));
          setAgentsState(agents.map(a => ({ ...a, status: "idle" as AgentStatus, progress: 0 })));
          setActive("idea");
        }} />
      <ArtifactPreviewDialog artifact={artifactPreview} onOpenChange={() => setArtifactPreview(null)} />
      <MemoryDialog category={memoryOpen} onOpenChange={() => setMemoryOpen(null)} />
    </TooltipProvider>
  );
}

/* ─────────────────────────  BUILDER DIALOGS  ────────────────────────── */

function ExportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [format, setFormat] = useState("md");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export build</DialogTitle>
          <DialogDescription>Download the full build state — artifacts, decisions, and activity.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="md">Markdown bundle (.zip)</SelectItem>
                <SelectItem value="pdf">PDF report</SelectItem>
                <SelectItem value="json">JSON snapshot</SelectItem>
                <SelectItem value="notion">Send to Notion</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={() => { onOpenChange(false); toast.success(`Export queued as ${format.toUpperCase()}`); }}>
            <Download className="h-3 w-3 mr-1.5" /> Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewBuildDialog({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (v: boolean) => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setName(""); setGoal(""); } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start a new build</DialogTitle>
          <DialogDescription>Give Arvo a scope and it'll set up the pipeline.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="bn" className="text-xs">Build name</Label>
            <Input id="bn" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Habit Tracker MVP" className="h-9 text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bg" className="text-xs">Primary goal</Label>
            <Textarea id="bg" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ship a working MVP in 2 weeks with auth and streaks." className="min-h-[80px] text-xs" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" disabled={!name.trim()} onClick={() => { onCreate(name.trim() || "Untitled build"); onOpenChange(false); setName(""); setGoal(""); }}>
            <Sparkles className="h-3 w-3 mr-1.5" /> Start build
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ArtifactPreviewDialog({ artifact, onOpenChange }: { artifact: { name: string; kind: string; body: string } | null; onOpenChange: () => void }) {
  return (
    <Dialog open={!!artifact} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{artifact?.name}</DialogTitle>
          <DialogDescription>{artifact?.kind}</DialogDescription>
        </DialogHeader>
        <pre className="max-h-[60vh] overflow-y-auto rounded-lg border border-border bg-muted/30 p-4 text-xs whitespace-pre-wrap font-mono">
          {artifact?.body}
        </pre>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onOpenChange}>Close</Button>
          <Button size="sm" onClick={() => { navigator.clipboard?.writeText(artifact?.body || ""); toast.success("Copied to clipboard"); }}>
            <Copy className="h-3 w-3 mr-1.5" /> Copy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const memoryDetails: Record<string, string[]> = {
  "Requirements": ["User can compute CGPA across 3 grading scales", "Semester history exportable to PDF", "Mobile-first responsive layout", "Offline first — cached local state"],
  "Architecture Decisions": ["React + Vite frontend", "Supabase Postgres backend", "PWA with service worker", "Zustand for state", "Deploy target: Vercel edge"],
  "User Decisions": ["Prefer semester-based aggregation over year", "Allow custom grading scale entry", "Skip auth for v0 — anonymous local mode"],
  "Prompts": ["Design brief prompt · v2.1", "Onboarding copy prompt · v1.0", "Empty state prompt · v0.3"],
  "Generated Assets": ["12 wireframes", "8 component variants", "Empty state illustrations", "Icon set (32 icons)"],
  "Risks": ["Testing coverage under threshold", "Offline sync conflicts unhandled", "PDF export size on large datasets"],
};

function MemoryDialog({ category, onOpenChange }: { category: string | null; onOpenChange: () => void }) {
  const [q, setQ] = useState("");
  const items = category ? (memoryDetails[category] ?? []) : [];
  const filtered = items.filter(i => i.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open={!!category} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{category}</DialogTitle>
          <DialogDescription>Build memory · searchable log</DialogDescription>
        </DialogHeader>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="h-8 text-xs" />
        <div className="space-y-1 max-h-[50vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No matches</p>
          ) : filtered.map((it, i) => (
            <div key={i} className="rounded-md border border-border/60 bg-background/40 px-3 py-2 text-xs">{it}</div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onOpenChange}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ────────────────────────────  SUBCOMPONENTS  ─────────────────────────── */

function Kpi({ label, value, sub, accent, tone }: { label: string; value: string; sub?: string; accent?: boolean; tone?: "success" }) {
  return (
    <div className={cn("bg-card p-3.5 min-w-[110px]", accent && "bg-gradient-to-br from-primary/10 to-transparent")}>
      <p className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn(
        "mt-1 text-xl font-semibold tracking-tight tabular-nums",
        accent && "text-primary",
        tone === "success" && "text-emerald-400",
      )}>{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function Intel({
  icon: Icon, label, value, sub, tone, cta, onClick,
}: {
  icon: typeof Lightbulb; label: string; value: string; sub: string;
  tone?: "primary" | "warning" | "success"; cta?: boolean; onClick?: () => void;
}) {
  const toneClass =
    tone === "primary" ? "border-primary/40 bg-primary/[0.05]" :
    tone === "warning" ? "border-amber-400/30 bg-amber-400/[0.04]" :
    tone === "success" ? "border-emerald-400/30 bg-emerald-400/[0.04]" :
    "border-border bg-background/40";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn("text-left w-full rounded-xl border p-3.5 transition-colors", toneClass, onClick && "hover:brightness-110 cursor-pointer")}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn(
          "h-3 w-3",
          tone === "primary" ? "text-primary" :
          tone === "warning" ? "text-amber-400" :
          tone === "success" ? "text-emerald-400" : "text-muted-foreground",
        )} />
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      </div>
      <p className="mt-2 text-sm font-semibold leading-tight">{value}</p>
      <div className="mt-1 flex items-center justify-between">
        <p className="text-[11px] text-muted-foreground">{sub}</p>
        {cta && <ArrowRight className="h-3 w-3 text-primary" />}
      </div>
    </button>
  );
}

type ArtifactAction = "Preview" | "Copy" | "Regenerate" | "Send to AI" | "Export" | "History" | "Edit" | "Duplicate" | "Send to Lovable" | "Send to v0" | "Send to Cursor" | "Delete";

function ArtifactRow({
  name, kind, updated, version, status, onAction,
}: {
  name: string; kind: string; updated: string; version: string; status: "ready" | "draft" | "generating";
  onAction?: (action: ArtifactAction) => void;
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className="group rounded-lg border border-border bg-background/40 p-3 hover:border-foreground/20 hover:bg-background transition-all focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium truncate">{name}</p>
                {status === "generating" && <Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />}
                {status === "draft" && <CircleDot className="h-3 w-3 text-muted-foreground shrink-0" />}
                {status === "ready" && <Check className="h-3 w-3 text-emerald-400 shrink-0" />}
              </div>
              <p className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                {kind} · {version} · {updated}
              </p>
            </div>
            <Badge variant="outline" className="text-[9px] h-4 px-1.5 shrink-0">{status}</Badge>
          </div>
          <div className="mt-2.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <ArtifactBtn icon={Eye} label="Preview" onClick={() => onAction?.("Preview")} />
            <ArtifactBtn icon={Copy} label="Copy" onClick={() => onAction?.("Copy")} />
            <ArtifactBtn icon={RefreshCw} label="Regenerate" onClick={() => onAction?.("Regenerate")} />
            <ArtifactBtn icon={Send} label="Send to AI" onClick={() => onAction?.("Send to AI")} />
            <ArtifactBtn icon={Download} label="Export" onClick={() => onAction?.("Export")} />
            <ArtifactBtn icon={GitBranch} label="History" onClick={() => onAction?.("History")} />
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={() => onAction?.("Preview")}><Eye className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Edit")}><FileText className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Edit</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Copy")}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Copy</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Duplicate")}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Duplicate</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Export")}><Download className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Export</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onAction?.("Send to Lovable")}><Send className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Send to Lovable</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Send to v0")}><Send className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Send to v0</span></ContextMenuItem>
        <ContextMenuItem onClick={() => onAction?.("Send to Cursor")}><Send className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Send to Cursor</span></ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onAction?.("History")}><GitBranch className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Version history</span></ContextMenuItem>
        <ContextMenuItem className="text-destructive focus:text-destructive" onClick={() => onAction?.("Delete")}>
          <Trash2 className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Delete</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function ArtifactBtn({ icon: Icon, label, onClick }: { icon: typeof Eye; label: string; onClick?: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button onClick={onClick} className="h-6 w-6 grid place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
          <Icon className="h-3 w-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-[10px]">{label}</TooltipContent>
    </Tooltip>
  );
}

function AgentCell({ agent }: { agent: typeof agents[number] }) {
  const isLive = agent.status === "working" || agent.status === "thinking";
  return (
    <div className="bg-card p-3.5 hover:bg-accent/10 transition-colors">
      <div className="flex items-start gap-2.5">
        <div className={cn(
          "grid h-8 w-8 place-items-center rounded-lg shrink-0",
          isLive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
        )}>
          <agent.icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-medium truncate">{agent.name}</p>
            <span className="font-mono text-[9px] text-muted-foreground">{agent.role}</span>
          </div>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{agent.objective}</p>
        </div>
        <Badge variant="outline" className={cn("text-[9px] h-4 px-1.5 capitalize shrink-0", agentTone[agent.status])}>
          {agent.status === "working" && <Loader2 className="h-2 w-2 animate-spin mr-0.5" />}
          {agent.status}
        </Badge>
      </div>
      <div className="mt-2.5 pl-10">
        <p className="text-[11px] text-foreground/70 truncate">{agent.task}</p>
        {agent.progress > 0 && agent.progress < 100 && (
          <Progress value={agent.progress} className="h-0.5 mt-1.5" />
        )}
      </div>
    </div>
  );
}

function SidePanel({ title, icon: Icon, children }: { title: string; icon: typeof Sparkles; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border">
        <Icon className="h-3 w-3 text-muted-foreground" />
        <h3 className="text-[10px] font-medium uppercase tracking-widest">{title}</h3>
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}

function Reco({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md px-2.5 py-2 hover:bg-accent/40 transition-colors cursor-pointer group flex items-start gap-2">
      <ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform" />
      <p className="text-[11px] leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}
