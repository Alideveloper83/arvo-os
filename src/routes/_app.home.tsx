import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUp, Mic, Paperclip, Sparkles, RefreshCw, GitBranch, CheckSquare,
  FileText, Bot, FolderKanban, ArrowRight, Activity, Hammer, Search,
  FolderPlus, Upload, FileSignature, GitFork, CheckCircle2, AlertTriangle, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { initialProjects, initialActivity, initialTasks, greeting, type ProjectHealth, type ActivityKind, type ActivityItem } from "@/lib/mock-data";
import { toast } from "sonner";
import { auth } from "@/lib/mock-auth";

export const Route = createFileRoute("/_app/home")({
  head: () => ({ meta: [{ title: "Home — Arvo" }] }),
  component: HomePage,
});

const quickChips = [
  { icon: Hammer, label: "Build Product" },
  { icon: Search, label: "Research Topic" },
  { icon: FolderPlus, label: "Create Project" },
  { icon: Upload, label: "Upload Document" },
  { icon: FileSignature, label: "Generate PRD" },
  { icon: GitFork, label: "Analyze Repository" },
];

const initialBriefing = {
  tasks: initialTasks.filter((t) => !t.done).slice(0, 3),
  suggestions: ["Ship the workspace polish pass", "Review the Q1 roadmap doc", "Cut a preview build of feature/builder"],
  deploys: ["arvo-landing → production · success"],
  activity: ["Maya commented on Q1 Roadmap"],
};

const altBriefing = {
  tasks: initialTasks.filter((t) => !t.done).slice(1, 4),
  suggestions: ["Draft launch tweet thread", "Sketch Budget Tracker schema", "Outline Builder Workspace API"],
  deploys: ["arvo-core → preview · queued"],
  activity: ["Agent finished weekly digest"],
};

const healthMap: Record<ProjectHealth, { label: string; color: string; bg: string; Icon: typeof CheckCircle2 }> = {
  healthy: { label: "Healthy", color: "text-success", bg: "bg-success/10", Icon: CheckCircle2 },
  attention: { label: "Needs Attention", color: "text-warning", bg: "bg-warning/10", Icon: AlertTriangle },
  risk: { label: "At Risk", color: "text-destructive", bg: "bg-destructive/10", Icon: AlertCircle },
};

function HomePage() {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name?.split(" ")[0] || "Alex";
  const [prompt, setPrompt] = useState("");
  const [briefing, setBriefing] = useState(initialBriefing);
  const [refreshing, setRefreshing] = useState(false);
  const [projects] = useState(initialProjects);

  const submit = () => {
    if (!prompt.trim()) return;
    toast.success("Conversation started");
    navigate({ to: "/workspace" });
  };

  const refreshBriefing = () => {
    setRefreshing(true);
    setTimeout(() => {
      setBriefing((b) => (b === initialBriefing ? altBriefing : initialBriefing));
      setRefreshing(false);
      toast("Briefing refreshed");
    }, 700);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
      {/* COMPACT GREETING */}
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="mt-0.5 text-xl sm:text-2xl font-semibold tracking-tight truncate">
            {greeting()}, <span className="text-foreground/90">{name}</span>
          </h1>
        </div>
        <Button variant="outline" size="sm" className="h-8 gap-1.5 shrink-0" onClick={() => navigate({ to: "/workspace" })}>
          <Sparkles className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Open Workspace</span>
        </Button>
      </div>

      {/* AI COMMAND CENTER */}
      <section className="rounded-2xl border border-border bg-card shadow-elevated overflow-hidden">
        <div className="border-b border-border bg-gradient-to-r from-primary/[0.06] via-card to-card px-4 py-2 flex items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-primary/15">
            <Sparkles className="h-3 w-3 text-primary" />
          </span>
          <span className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Command Center</span>
          <span className="ml-auto text-[10px] text-muted-foreground hidden sm:inline">⌘K for palette · ⏎ to send</span>
        </div>
        <div className="p-3">
          <div className="relative rounded-xl border border-border/60 bg-background focus-within:border-primary/50 focus-within:shadow-glow transition-all">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Ask Arvo to build, research, plan, or analyze…"
              className="min-h-[88px] resize-none border-0 bg-transparent px-4 pt-3 pb-12 text-sm focus-visible:ring-0"
            />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
              <div className="flex items-center gap-0.5">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast("Attach file")} aria-label="Attach file">
                  <Paperclip className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast("Voice input coming soon")} aria-label="Voice input">
                  <Mic className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Button size="icon" className="h-7 w-7 rounded-lg" onClick={submit} disabled={!prompt.trim()}>
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {quickChips.map((c) => (
              <button
                key={c.label}
                onClick={() => setPrompt(c.label + ": ")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
              >
                <c.icon className="h-3 w-3" />
                {c.label}
              </button>
            ))}
          </div>
          {/* Contextual AI suggestions */}
          <div className="mt-3 pt-3 border-t border-border/60">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 mb-1.5 font-medium">Suggested for you</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                `Continue ${projects[0]?.name ?? "project"}`,
                `Review ${projects[1]?.name ?? "next project"}`,
                "Generate weekly digest",
                "Draft launch checklist",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => { setPrompt(s); toast(`Loaded: ${s}`); }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary/[0.06] border border-primary/20 px-2 py-1 text-[11px] text-foreground/80 hover:bg-primary/10 hover:border-primary/40 transition-colors"
                >
                  <Sparkles className="h-2.5 w-2.5 text-primary" />
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PROJECTS + BRIEFING */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Active projects</h2>
            <Link to="/projects" className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.map((p) => {
              const h = healthMap[p.health];
              return (
                <Link
                  to="/projects/$id"
                  params={{ id: p.id }}
                  key={p.id}
                  className="group rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg shrink-0">{p.icon}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">Updated {p.updatedAt}</p>
                      </div>
                    </div>
                    {p.aiActive && (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] text-primary">
                        <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />
                        AI
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] ${h.bg} ${h.color}`}>
                      <h.Icon className="h-2.5 w-2.5" /> {h.label}
                    </span>
                    <Badge variant="secondary" className="text-[10px] capitalize">{p.status}</Badge>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-[10px] mb-1.5 text-muted-foreground">
                      <span>{p.tasks.done}/{p.tasks.total} tasks</span>
                      <span className="font-mono">{p.progress}%</span>
                    </div>
                    <Progress value={p.progress} className="h-1" />
                  </div>
                  <p className="mt-3 text-[10px] text-muted-foreground font-mono">Last AI · {p.lastAiActivity}</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* DAILY BRIEFING */}
        <aside className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-gradient-to-br from-primary/[0.08] via-card to-card">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <h3 className="text-sm font-medium">Daily briefing</h3>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={refreshBriefing} disabled={refreshing}>
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
          </div>
          <div className="divide-y divide-border">
            {refreshing ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ) : (
              <>
                <BriefingBlock icon={CheckSquare} label="Tasks due today">
                  {briefing.tasks.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{t.title}</span>
                      <span className={`shrink-0 text-[9px] font-mono uppercase ${t.priority === "high" ? "text-destructive" : "text-muted-foreground"}`}>{t.priority}</span>
                    </li>
                  ))}
                </BriefingBlock>
                <BriefingBlock icon={Sparkles} label="AI suggestions">
                  {briefing.suggestions.map((s) => (<li key={s}>{s}</li>))}
                </BriefingBlock>
                <BriefingBlock icon={GitBranch} label="Deployments">
                  {briefing.deploys.map((s) => (<li key={s} className="font-mono text-[10.5px]">{s}</li>))}
                </BriefingBlock>
                <BriefingBlock icon={Activity} label="Recent activity">
                  {briefing.activity.map((s) => (<li key={s}>{s}</li>))}
                </BriefingBlock>
              </>
            )}
          </div>
        </aside>
      </section>

      {/* RECENT ACTIVITY — GROUPED */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium">Recent activity</h2>
          <span className="text-[10px] text-muted-foreground font-mono">Last 24h</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <ActivityGroup label="Deployments" kind="deploy" items={initialActivity.filter((a) => a.kind === "deploy")} />
          <ActivityGroup label="Tasks" kind="task" items={initialActivity.filter((a) => a.kind === "task")} />
          <ActivityGroup label="Documents" kind="doc" items={initialActivity.filter((a) => a.kind === "doc")} />
          <ActivityGroup label="AI Actions" kind="ai" items={[...initialActivity.filter((a) => a.kind === "ai"), ...initialActivity.filter((a) => a.kind === "project")]} />
        </div>
      </section>
    </div>
  );
}

function BriefingBlock({ icon: Icon, label, children }: { icon: typeof Sparkles; label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon className="h-3 w-3 text-muted-foreground" />
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
      </div>
      <ul className="space-y-1 text-[11.5px] text-foreground/85 [&>li]:leading-snug">
        {children}
      </ul>
    </div>
  );
}

function ActivityGroup({ label, kind, items }: { label: string; kind: ActivityKind | "ai"; items: ActivityItem[] }) {
  const icons: Record<string, typeof GitBranch> = {
    deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Bot, project: FolderKanban,
  };
  const Icon = icons[kind] || Bot;
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
        <div className="grid h-6 w-6 place-items-center rounded-md bg-muted">
          <Icon className="h-3 w-3" />
        </div>
        <span className="text-xs font-medium">{label}</span>
        <span className="ml-auto text-[10px] text-muted-foreground font-mono">{items.length}</span>
      </div>
      <ul className="divide-y divide-border">
        {items.length === 0 && <li className="px-3 py-4 text-center text-[11px] text-muted-foreground">Nothing yet</li>}
        {items.slice(0, 4).map((a) => (
          <li key={a.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate">
              <span className="text-muted-foreground">{a.text} </span>
              <span className="font-medium">{a.target}</span>
            </span>
            <span className="text-[10px] text-muted-foreground font-mono shrink-0">{a.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
