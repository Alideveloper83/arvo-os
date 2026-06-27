import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUp, Sparkles, RefreshCw, GitBranch, CheckSquare, FileText, Bot,
  FolderKanban, ArrowRight, Hammer, Search, FileSignature, GitFork, Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { initialProjects, initialActivity, initialTasks, greeting } from "@/lib/mock-data";
import { toast } from "sonner";
import { auth } from "@/lib/mock-auth";
import { ProjectRow } from "@/components/project-card";

export const Route = createFileRoute("/_app/home")({
  head: () => ({ meta: [{ title: "Home — Arvo" }] }),
  component: HomePage,
});

const quickActions = [
  { icon: Hammer, label: "Build Product" },
  { icon: Search, label: "Research" },
  { icon: FileSignature, label: "Generate PRD" },
  { icon: GitFork, label: "Analyze Repo" },
];

const briefingA = {
  tasks: initialTasks.filter((t) => !t.done).slice(0, 3),
  agents: ["Weekly digest ready", "Research synthesis complete"],
  deploys: ["arvo-landing → prod · success"],
};
const briefingB = {
  tasks: initialTasks.filter((t) => !t.done).slice(1, 4),
  agents: ["Draft launch checklist queued"],
  deploys: ["arvo-core → preview · queued"],
};

function HomePage() {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name?.split(" ")[0] || "Alex";
  const [prompt, setPrompt] = useState("");
  const [briefing, setBriefing] = useState(briefingA);
  const [refreshing, setRefreshing] = useState(false);

  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.archived).slice(0, 3);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);

  const submit = () => {
    if (!prompt.trim()) return;
    toast.success("Conversation started");
    navigate({ to: "/workspace" });
  };

  const refreshBriefing = () => {
    setRefreshing(true);
    setTimeout(() => {
      setBriefing((b) => (b === briefingA ? briefingB : briefingA));
      setRefreshing(false);
    }, 500);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-10">
      {/* COMMAND CENTER — primary focal point */}
      <section className="space-y-4">
        <div className="relative rounded-2xl border border-border/80 bg-card shadow-elevated focus-within:border-primary/60 focus-within:shadow-glow hover:border-border transition-all">
          <div className="absolute left-5 top-5 pointer-events-none">
            <Sparkles className="h-4 w-4 text-primary/70" />
          </div>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder="Ask Arvo to build, research, plan, or analyze…"
            rows={2}
            className="min-h-[88px] resize-none bg-transparent border-0 pl-12 pr-16 pt-4 pb-4 text-[15px] leading-relaxed placeholder:text-muted-foreground/70 focus-visible:ring-0"
          />
          <Button
            size="icon"
            className="absolute right-3 bottom-3 h-10 w-10 rounded-xl shadow-glow"
            onClick={submit}
            disabled={!prompt.trim()}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {quickActions.map((a) => (
            <button
              key={a.label}
              onClick={() => setPrompt(a.label + ": ")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              <a.icon className="h-3 w-3" />
              {a.label}
            </button>
          ))}
        </div>
      </section>

      {/* GREETING — supporting */}
      <div className="text-center space-y-1">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-mono">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h1 className="text-lg sm:text-xl font-medium tracking-tight text-foreground/90">
          {greeting()}, <span className="text-foreground">{name}</span>
          <span className="text-muted-foreground"> — what do you want to build today?</span>
        </h1>
      </div>

      {/* CONTINUE WORKING + DAILY BRIEFING — side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Continue working — 2/3 */}
        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Continue working</h2>
            <Link to="/projects" className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              All projects <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {continueWorking.map((p) => (
              <ProjectRow key={p.id} project={p} />
            ))}
          </div>
        </section>

        {/* Daily briefing — 1/3 */}
        <section className="rounded-xl border border-border bg-card overflow-hidden self-start">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <h3 className="text-sm font-medium">Daily briefing</h3>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={refreshBriefing} disabled={refreshing}>
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
          </div>
          {refreshing ? (
            <div className="p-4 space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-4/6" />
            </div>
          ) : (
            <div className="divide-y divide-border">
              <BriefingCell icon={CheckSquare} label="Tasks Due" count={briefing.tasks.length}>
                {briefing.tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{t.title}</span>
                    <span className={`shrink-0 text-[9px] font-mono uppercase ${t.priority === "high" ? "text-destructive" : "text-muted-foreground"}`}>{t.priority}</span>
                  </li>
                ))}
              </BriefingCell>
              <BriefingCell icon={Bot} label="Agent Updates" count={briefing.agents.length}>
                {briefing.agents.map((s) => (<li key={s} className="truncate">{s}</li>))}
              </BriefingCell>
              <BriefingCell icon={GitBranch} label="Deployments" count={briefing.deploys.length}>
                {briefing.deploys.map((s) => (<li key={s} className="font-mono text-[10.5px] truncate">{s}</li>))}
              </BriefingCell>
            </div>
          )}
        </section>
      </div>

      {/* RECENT ACTIVITY */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-sm font-medium">Recent activity</h2>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">Last 24h</span>
        </div>
        <ul className="rounded-xl border border-border bg-card divide-y divide-border">
          {initialActivity.slice(0, 6).map((a) => {
            const icons = { deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Bot, project: FolderKanban };
            const Icon = icons[a.kind] || Bot;
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-[12px] hover:bg-accent/20 transition-colors">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <span className="truncate flex-1 leading-tight">
                  <span className="text-muted-foreground">{a.text} </span>
                  <span className="font-medium text-foreground">{a.target}</span>
                </span>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums">{a.time}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function BriefingCell({
  icon: Icon, label, count, children,
}: { icon: typeof Sparkles; label: string; count: number; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Icon className="h-3 w-3 text-muted-foreground" />
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
        </div>
        <span className="text-[10px] font-mono text-muted-foreground">{count}</span>
      </div>
      <ul className="space-y-1 text-[11.5px] text-foreground/85 [&>li]:leading-snug">
        {children}
      </ul>
    </div>
  );
}
