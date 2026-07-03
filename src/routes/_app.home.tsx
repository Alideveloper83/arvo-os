import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUp, Sparkles, RefreshCw, GitBranch, CheckSquare, FileText, Bot,
  FolderKanban, ArrowRight, Hammer, Search, FileSignature, GitFork, Activity,
  Paperclip, AtSign, Command, ChevronRight, Zap, Rocket, BookOpen, PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { initialProjects, initialActivity, initialCommandCenter, greeting, type CommandCenterItem } from "@/lib/mock-data";
import { toast } from "sonner";
import { auth } from "@/lib/mock-auth";
import { ProjectSnapshotCard } from "@/components/project-card";

export const Route = createFileRoute("/_app/home")({
  head: () => ({ meta: [{ title: "Home — Arvo" }] }),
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

function HomePage() {
  const navigate = useNavigate();
  const user = auth.get();
  const name = user?.name?.split(" ")[0] || "Alex";
  const [prompt, setPrompt] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const pinned = initialProjects.filter((p) => p.pinned && !p.archived);
  const recent = initialProjects.filter((p) => !p.archived).slice(0, 4);
  const continueWorking = (pinned.length ? pinned : recent).slice(0, 4);

  const submit = () => {
    if (!prompt.trim()) return;
    toast.success("Conversation started");
    navigate({ to: "/workspace" });
  };

  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 400);
  };

  // Group timeline items
  const timelineBuckets: { label: string; items: typeof initialActivity }[] = [
    { label: "Today", items: initialActivity.filter((a) => !/Yesterday|d ago|w ago/.test(a.time)) },
    { label: "Yesterday", items: initialActivity.filter((a) => a.time === "Yesterday") },
    { label: "Earlier", items: initialActivity.filter((a) => /d ago|w ago/.test(a.time)) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* HERO */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute -inset-x-6 -top-4 bottom-8 -z-10 opacity-60">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/0.12),transparent_60%)]" />
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            <p className="text-[11px] text-muted-foreground font-mono">
              {greeting()}, <span className="text-foreground/90">{name}</span>
              <span className="mx-1.5 text-muted-foreground/40">/</span>
              {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <span>2 agents idle</span>
            <span className="text-muted-foreground/40">·</span>
            <span>1 deploy live</span>
          </div>
        </div>

        <div className="relative rounded-2xl border border-border/70 bg-gradient-to-b from-card to-card/60 shadow-elevated overflow-hidden focus-within:border-primary/60 focus-within:shadow-glow transition-all">
          <div className="flex items-center gap-1.5 px-3.5 pt-3 pb-2 border-b border-border/50">
            <button className="inline-flex items-center gap-1.5 text-[11px] text-foreground/80 hover:text-foreground rounded-md px-2 py-1 hover:bg-accent/60 transition-colors">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Build mode
              <ChevronRight className="h-2.5 w-2.5 opacity-50 rotate-90" />
            </button>
            <span className="text-muted-foreground/40 text-[10px]">·</span>
            <button className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground rounded-md px-2 py-1 hover:bg-accent/60 transition-colors">
              <Sparkles className="h-3 w-3" />
              Claude Sonnet 4
            </button>
            <div className="ml-auto flex items-center gap-1">
              <span className="hidden sm:inline text-[10px] text-muted-foreground/70 font-mono">All agents ready</span>
            </div>
          </div>

          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder="What do you want to build, research, or ship today?"
            rows={3}
            className="min-h-[112px] resize-none bg-transparent border-0 px-4 pt-3 pb-2 text-[15px] leading-relaxed placeholder:text-muted-foreground/60 focus-visible:ring-0"
          />

          <div className="flex items-center gap-1 px-2.5 pb-2.5">
            <div className="flex items-center gap-0.5">
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => toast("Attach files")}>
                <Paperclip className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => toast("Mention a project")}>
                <AtSign className="h-3.5 w-3.5" />
              </Button>
              <div className="mx-1 h-4 w-px bg-border" />
              <div className="flex items-center gap-0.5">
                {quickActions.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => setPrompt(a.prompt)}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
                  >
                    <a.icon className="h-3 w-3" />
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline text-[10px] text-muted-foreground font-mono">
                <kbd className="rounded border border-border bg-background px-1 py-0.5 text-[10px]">↵</kbd> to send
              </span>
              <Button
                size="sm"
                className="h-8 gap-1.5 rounded-lg shadow-glow"
                onClick={submit}
                disabled={!prompt.trim()}
              >
                Ask Arvo
                <ArrowUp className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex md:hidden flex-wrap gap-1.5">
          {quickActions.map((a) => (
            <button
              key={a.label}
              onClick={() => setPrompt(a.prompt)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              <a.icon className="h-3 w-3" />
              {a.label}
            </button>
          ))}
        </div>
      </section>

      {/* CONTINUE WORKING — snapshot grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Continue working</h2>
          </div>
          <Link to="/projects" className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            All projects <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {continueWorking.map((p) => (
            <ProjectSnapshotCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      {/* AI COMMAND CENTER */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="grid h-6 w-6 place-items-center rounded-md bg-primary/10">
              <Sparkles className="h-3 w-3 text-primary" />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-wider font-medium">AI Command Center</h3>
              <p className="text-[10px] text-muted-foreground">What Arvo did while you were away</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <div className="divide-y divide-border/60">
          {initialCommandCenter.map((c) => {
            const { Icon, tone } = ccKindMap[c.kind];
            return (
              <div key={c.id} className="group flex items-start gap-3 px-4 py-3 hover:bg-accent/20 transition-colors">
                <div className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tone}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-medium leading-tight text-foreground truncate">{c.title}</p>
                    <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums">{c.time}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug truncate">{c.detail}</p>
                </div>
                {c.suggested && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 shrink-0 gap-1 px-2 text-[10.5px] text-primary hover:text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    onClick={() => c.suggested?.path && navigate({ to: c.suggested.path })}
                  >
                    {c.suggested.label} <ArrowRight className="h-2.5 w-2.5" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* TIMELINE grouped */}
      <section>
        <div className="flex items-center justify-between mb-3 px-0.5">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Timeline</h2>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">Last 7 days</span>
        </div>
        <div className="space-y-5">
          {timelineBuckets.map((g) => (
            <div key={g.label}>
              <div className="mb-2 flex items-center gap-2 px-0.5">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-medium">{g.label}</span>
                <span className="text-[10px] font-mono text-muted-foreground/50 tabular-nums">{g.items.length}</span>
              </div>
              <ol className="relative">
                <div aria-hidden className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
                {g.items.map((a) => {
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
                    <li key={a.id} className="relative flex items-center gap-3 py-1.5 hover:bg-accent/20 rounded-md -mx-2 px-2 transition-colors">
                      <div className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full ring-4 ring-background ${tones[a.kind]}`}>
                        <Icon className="h-3 w-3" />
                      </div>
                      <p className="text-[12px] leading-none flex-1 min-w-0 truncate">
                        <span className="text-muted-foreground">{a.text} </span>
                        <span className="font-medium text-foreground">{a.target}</span>
                      </p>
                      <span className="text-[10px] text-muted-foreground font-mono shrink-0 tabular-nums">{a.time}</span>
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
