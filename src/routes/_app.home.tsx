import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp, Sparkles, RefreshCw, GitBranch, CheckSquare, FileText, Bot,
  FolderKanban, ArrowRight, Hammer, Search, FileSignature, GitFork, Activity,
  Paperclip, AtSign, Command, ChevronRight, Zap, Rocket, BookOpen, PenLine,
  Target, History, Check, Upload, X, CircleDot,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { initialProjects } from "@/domains/projects";
import { initialActivity, initialCommandCenter, initialFocus, workspaceInsights, actionableStatus, greeting, type CommandCenterItem, type ActivityBucket, type ActivityItem } from "@/domains/home";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
import { ProjectSnapshotCard } from "@/domains/projects/components/ProjectSnapshotCard";
import { ProjectMiniCard } from "@/domains/projects/components/ProjectMiniCard";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";

export const Route = createFileRoute("/_app/home")({
  head: () => ({
    meta: [
      { title: "Home — Arvo AI Operating System" },
      { name: "description", content: "Your Arvo home dashboard: resume projects, review agent activity, and act on today's AI-prioritized focus." },
      { property: "og:title", content: "Home — Arvo AI Operating System" },
      { property: "og:description", content: "Resume projects, review agent activity, and act on today's AI-prioritized focus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const quickActions = [
  { icon: Hammer, label: "Build product", prompt: "Build a product: " },
  { icon: Search, label: "Research", prompt: "Research: " },
  { icon: FileSignature, label: "Generate PRD", prompt: "Generate a PRD for: " },
  { icon: GitFork, label: "Analyze repo", prompt: "Analyze this repo: " },
];

const ccKindMap: Record<CommandCenterItem["kind"], { Icon: typeof Sparkles; tone: string }> = {
  ai:       { Icon: Bot,        tone: "text-primary bg-primary/10" },
  deploy:   { Icon: Rocket,     tone: "text-success bg-success/10" },
  doc:      { Icon: BookOpen,   tone: "text-muted-foreground bg-muted" },
  research: { Icon: Search,     tone: "text-warning bg-warning/10" },
  review:   { Icon: PenLine,    tone: "text-primary bg-primary/10" },
};

const toneMap = {
  info: "text-primary bg-primary/10 border-primary/25",
  warn: "text-warning bg-warning/10 border-warning/25",
  success: "text-success bg-success/10 border-success/25",
} as const;

const bucketLabels: Record<ActivityBucket, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  older: "Earlier",
};

function HomePage() {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name?.split(" ")[0] || "Alex";

  const [prompt, setPrompt] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const [today, setToday] = useState("");
  const [insightIdx, setInsightIdx] = useState(0);
  const [reviewed, setReviewed] = usePersistedState<string[]>("arvo:home:reviewed", []);
  const [focusDone, setFocusDone] = usePersistedState<string[]>("arvo:home:focus-done", ["f1"]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Client-only date string (avoids SSR/client locale hydration mismatch)
  useEffect(() => {
    setToday(new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
  }, []);

  // Rotate greeting insight
  useEffect(() => {
    const t = setInterval(() => setInsightIdx((i) => (i + 1) % workspaceInsights.length), 5000);
    return () => clearInterval(t);
  }, []);

  // Auto-grow textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [prompt]);

  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.archived);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);
  const recentlyOpened = useMemo(
    () => [...recent].sort((a, b) => (a.lastOpened > b.lastOpened ? 1 : -1)).slice(0, 8),
    [recent],
  );

  const insight = workspaceInsights[insightIdx];
  const focusCompleted = initialFocus.filter((f) => focusDone.includes(f.id)).length;

  const submit = () => {
    if (!prompt.trim()) return;
    toast.success("Conversation started");
    navigate({ to: "/workspace" });
  };

  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => { setRefreshing(false); toast("Activity refreshed"); }, 500);
  };

  const applyQuickAction = (p: string) => {
    setPrompt(p);
    requestAnimationFrame(() => {
      const el = taRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files).map((f) => f.name);
    if (!dropped.length) return;
    setFiles((prev) => [...prev, ...dropped].slice(0, 4));
    toast.success(`${dropped.length} file${dropped.length > 1 ? "s" : ""} attached`);
  };

  const timelineBuckets = useMemo(() => {
    const order: ActivityBucket[] = ["today", "yesterday", "week", "older"];
    return order
      .map((b) => ({ key: b, label: bucketLabels[b], items: initialActivity.filter((a) => (a.bucket ?? "today") === b) }))
      .filter((g) => g.items.length > 0);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1120px] overflow-x-hidden px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* GREETING + AI INPUT */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute -inset-x-6 -top-4 bottom-8 -z-10 opacity-60">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/0.12),transparent_60%)]" />
        </div>

        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success animate-pulse" />
              <p className="min-w-0 truncate text-[11px] font-mono text-muted-foreground">
                {greeting()}, <span className="text-foreground/90">{name}</span>
                {today && (
                  <>
                    <span className="mx-1.5 text-muted-foreground/40">/</span>
                    {today}
                  </>
                )}
              </p>
            </div>
            <button
              onClick={() => navigate({ to: insight.path })}
              className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-md text-left text-[12.5px] text-foreground/90 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-primary" />
              <span key={insight.id} className="animate-fade-in truncate">{insight.text}</span>
              <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
            </button>
          </div>
        </div>

        {/* Actionable status chips */}
        <div className="mb-3 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {actionableStatus.map((s) => (
            <button
              key={s.id}
              onClick={() => navigate({ to: s.path })}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${toneMap[s.tone]}`}
            >
              <CircleDot className="h-2.5 w-2.5" />
              {s.text}
            </button>
          ))}
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`relative overflow-hidden rounded-2xl border bg-gradient-to-b from-card to-card/60 shadow-elevated transition-all focus-within:border-primary/60 focus-within:shadow-glow ${dragging ? "border-primary bg-primary/5" : "border-border/70"}`}
        >
          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-background/80 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-[12px] text-primary">
                <Upload className="h-4 w-4" /> Drop files to attach
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 border-b border-border/50 px-3.5 pt-3 pb-2">
            <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-foreground/80 transition-colors hover:bg-accent/60 hover:text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Build mode
              <ChevronRight className="h-2.5 w-2.5 rotate-90 opacity-50" />
            </button>
            <span className="text-[10px] text-muted-foreground/40">·</span>
            <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
              <Sparkles className="h-3 w-3" />
              Claude Sonnet 4
            </button>
            <span className="ml-auto hidden font-mono text-[10px] text-muted-foreground/70 sm:inline">All agents ready</span>
          </div>

          <Textarea
            ref={taRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder="What do you want to build, research, or ship today?"
            rows={3}
            className="min-h-[112px] resize-none overflow-hidden border-0 bg-transparent px-4 pt-3 pb-2 text-[15px] leading-relaxed placeholder:text-muted-foreground/60 focus-visible:ring-0"
          />

          {files.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {files.map((f, i) => (
                <span key={`${f}-${i}`} className="inline-flex max-w-[220px] items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-[10.5px] text-muted-foreground">
                  <Paperclip className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{f}</span>
                  <button
                    aria-label={`Remove ${f}`}
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="shrink-0 rounded hover:text-foreground"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 px-2.5 pb-2.5">
            <div className="flex min-w-0 items-center gap-0.5">
              <Button variant="ghost" size="icon" aria-label="Attach files" className="h-8 w-8 text-muted-foreground" onClick={() => toast("Drag files onto the composer to attach")}>
                <Paperclip className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Mention a project" className="h-8 w-8 text-muted-foreground" onClick={() => applyQuickAction("@")}>
                <AtSign className="h-3.5 w-3.5" />
              </Button>
              <div className="mx-1 h-4 w-px bg-border" />
              <div className="flex items-center gap-0.5">
                {quickActions.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => applyQuickAction(a.prompt)}
                    className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground md:inline-flex"
                  >
                    <a.icon className="h-3 w-3" />
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                <kbd className="rounded border border-border bg-background px-1 py-0.5 text-[10px]">↵</kbd> to send
              </span>
              <Button size="sm" className="h-8 gap-1.5 rounded-lg shadow-glow" onClick={submit} disabled={!prompt.trim()}>
                Ask Arvo
                <ArrowUp className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 md:hidden">
          {quickActions.map((a) => (
            <button
              key={a.label}
              onClick={() => applyQuickAction(a.prompt)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <a.icon className="h-3 w-3" />
              {a.label}
            </button>
          ))}
        </div>
      </section>

      {/* CONTINUE WORKING */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Continue working</h2>
          </div>
          <Link to="/projects" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
            All projects <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {continueWorking.map((p) => (
            <ProjectSnapshotCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      {/* TODAY'S FOCUS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <Target className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Today's focus</h2>
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground/60">{focusCompleted}/{initialFocus.length}</span>
          </div>
          <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">Prioritized by Arvo</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="h-0.5 bg-muted">
            <div className="h-full bg-primary transition-all duration-500" style={{ width: `${(focusCompleted / initialFocus.length) * 100}%` }} />
          </div>
          <ul className="divide-y divide-border/60">
            {initialFocus.map((f) => {
              const done = focusDone.includes(f.id);
              return (
                <li key={f.id} className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent/20">
                  <button
                    aria-label={done ? `Mark ${f.title} as not done` : `Mark ${f.title} as done`}
                    onClick={() => setFocusDone((prev) => (done ? prev.filter((x) => x !== f.id) : [...prev, f.id]))}
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${done ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/60"}`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[12.5px] leading-tight ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{f.title}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{f.hint}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 shrink-0 gap-1 px-2 text-[10.5px] text-primary opacity-0 transition-opacity hover:bg-primary/10 hover:text-primary focus:opacity-100 group-hover:opacity-100"
                    onClick={() => navigate({ to: f.path })}
                  >
                    Open <ArrowRight className="h-2.5 w-2.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* RECENTLY OPENED */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recently opened</h2>
          </div>
          <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">Scroll →</span>
        </div>
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
          {recentlyOpened.map((p) => (
            <ProjectMiniCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      {/* AGENT ACTIVITY */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/10">
              <Sparkles className="h-3 w-3 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-medium uppercase tracking-wider">Agent activity</h3>
              <p className="truncate text-[10px] text-muted-foreground">What your agents did while you were away</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" aria-label="Refresh agent activity" className="h-7 w-7 shrink-0" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <div className="divide-y divide-border/60">
          {initialCommandCenter.map((c) => {
            const { Icon, tone } = ccKindMap[c.kind];
            const isReviewed = reviewed.includes(c.id);
            return (
              <div key={c.id} className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/20 ${isReviewed ? "opacity-55" : ""}`}>
                <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tone}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-[12.5px] font-medium leading-tight text-foreground">{c.title}</p>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{c.time}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] leading-snug text-muted-foreground">{c.detail}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
                      <Bot className="h-2.5 w-2.5" /> {c.agent}
                    </span>
                    {c.suggested && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 gap-1 px-2 text-[10.5px] text-primary hover:bg-primary/10 hover:text-primary"
                        onClick={() => c.suggested?.path && navigate({ to: c.suggested.path })}
                      >
                        {c.suggested.label} <ArrowRight className="h-2.5 w-2.5" />
                      </Button>
                    )}
                    <button
                      onClick={() => {
                        setReviewed((prev) => (isReviewed ? prev.filter((x) => x !== c.id) : [...prev, c.id]));
                        if (!isReviewed) toast.success("Marked as reviewed");
                      }}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <Check className="h-2.5 w-2.5" /> {isReviewed ? "Reviewed" : "Mark as reviewed"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TIMELINE */}
      <section>
        <div className="mb-3 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Timeline</h2>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">Last 7 days</span>
        </div>
        <div className="space-y-5">
          {timelineBuckets.map((g) => (
            <div key={g.key}>
              <div className="mb-2 flex items-center gap-2 px-0.5">
                <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70">{g.label}</span>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground/50">{g.items.length}</span>
              </div>
              <ol className="relative">
                <div aria-hidden className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
                {g.items.map((a: ActivityItem) => {
                  const icons = { deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Bot, project: FolderKanban };
                  const tones = {
                    deploy: "text-success bg-success/10",
                    task: "text-primary bg-primary/10",
                    doc: "text-muted-foreground bg-muted",
                    ai: "text-primary bg-primary/10",
                    project: "text-warning bg-warning/10",
                  };
                  const Icon = icons[a.kind] || Bot;
                  return (
                    <li key={a.id}>
                      <button
                        onClick={() => a.path && navigate({ to: a.path })}
                        className="group relative -mx-2 flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <div className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full ring-4 ring-background ${tones[a.kind]}`}>
                          <Icon className="h-3 w-3" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] leading-snug">
                            <span className="text-muted-foreground">{a.text} </span>
                            <span className="font-medium text-foreground">{a.target}</span>
                          </p>
                          <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground/80">
                            {a.agent && <span className="text-muted-foreground">{a.agent} · </span>}
                            {a.detail}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{a.stamp ?? a.time}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-center gap-2 pt-2 pb-4 text-[10.5px] text-muted-foreground">
        <Command className="h-3 w-3" />
        <span>Press</span>
        <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        <span>to jump anywhere</span>
      </div>
    </div>
  );
}
