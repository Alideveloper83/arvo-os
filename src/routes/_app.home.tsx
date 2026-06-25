import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUp, Sparkles, RefreshCw, GitBranch, CheckSquare, FileText, Bot,
  FolderKanban, ArrowRight, Hammer, Search, FileSignature, GitFork, Activity, Command,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const pinned = initialProjects.filter((p) => p.pinned);
  const recent = initialProjects.filter((p) => !p.archived).slice(0, 3);
  const continueWorking = pinned.length ? pinned : recent;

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

  const openPalette = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* TOP — Search + Palette */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects, chats, documents…"
            onFocus={openPalette}
            className="h-9 pl-9 bg-muted/40 border-border/60"
            readOnly
          />
        </div>
        <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={openPalette}>
          <Command className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Palette</span>
          <kbd className="ml-1 hidden sm:inline rounded border border-border bg-background px-1 py-0.5 font-mono text-[10px] text-muted-foreground">⌘K</kbd>
        </Button>
      </div>

      {/* GREETING */}
      <div className="text-center space-y-1">
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          {greeting()}, <span className="text-foreground/90">{name}</span>
        </h1>
        <p className="text-sm text-muted-foreground">What do you want to build today?</p>
      </div>

      {/* COMMAND CENTER — Cursor-style bar */}
      <section className="space-y-3">
        <div className="relative rounded-2xl border border-border bg-card shadow-elevated focus-within:border-primary/50 focus-within:shadow-glow transition-all">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
            placeholder="Ask Arvo to build, research, plan, or analyze…"
            className="h-14 bg-transparent border-0 pl-5 pr-14 text-sm focus-visible:ring-0"
          />
          <Button
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg"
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

      {/* CONTINUE WORKING */}
      <section className="space-y-3">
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

      {/* DAILY BRIEFING — compact */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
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
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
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

      {/* RECENT ACTIVITY — last 5 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-sm font-medium">Recent activity</h2>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">Last 24h</span>
        </div>
        <ul className="rounded-xl border border-border bg-card divide-y divide-border">
          {initialActivity.slice(0, 5).map((a) => {
            const icons = { deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Bot, project: FolderKanban };
            const Icon = icons[a.kind] || Bot;
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-[11.5px]">
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-muted">
                  <Icon className="h-3 w-3" />
                </div>
                <span className="truncate flex-1">
                  <span className="text-muted-foreground">{a.text} </span>
                  <span className="font-medium">{a.target}</span>
                </span>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">{a.time}</span>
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
    <div className="p-4">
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
