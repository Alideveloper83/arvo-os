import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUp, Hammer, FolderPlus, Search, Upload, Sparkles, RefreshCw, GitBranch, CheckSquare,
  FileText, MessageSquare, FolderKanban, ArrowRight, Clock, Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { initialProjects, initialActivity, heroExamples, greeting } from "@/lib/mock-data";
import { toast } from "sonner";
import { auth } from "@/lib/mock-auth";

export const Route = createFileRoute("/_app/home")({
  head: () => ({ meta: [{ title: "Home — Arvo" }] }),
  component: HomePage,
});

const quickActions = [
  { icon: Hammer, title: "Build Something", desc: "Start the builder workspace", color: "from-violet-500/20 to-violet-500/0", path: "/builder" as const },
  { icon: FolderPlus, title: "Create Project", desc: "Spin up a new initiative", color: "from-emerald-500/20 to-emerald-500/0", path: "/projects" as const },
  { icon: Search, title: "Research Topic", desc: "AI-assisted research", color: "from-sky-500/20 to-sky-500/0", path: "/workspace" as const },
  { icon: Upload, title: "Upload Document", desc: "Add to knowledge base", color: "from-amber-500/20 to-amber-500/0", path: "/knowledge" as const },
];

const initialBriefing = [
  "You have 3 active projects in flight.",
  "2 tasks are overdue — both on Arvo Platform.",
  "Your Vercel deployment for arvo-landing succeeded.",
  "Suggested next step: Finish Builder Workspace design.",
];

const altBriefing = [
  "Focus time today: 4h 12m logged so far.",
  "1 PR awaiting your review on arvo-core.",
  "Maya commented on the Q1 Roadmap document.",
  "Suggested next step: Ship the workspace v1 polish pass.",
];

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
    }, 800);
  };

  const activityIcon = (k: string) => {
    const m: Record<string, typeof GitBranch> = { deploy: GitBranch, task: CheckSquare, doc: FileText, comment: MessageSquare, project: FolderKanban };
    return m[k] || Clock;
  };

  if (projects.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 md:py-14 space-y-12">
      {/* HERO */}
      <section className="text-center space-y-6 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="mt-2 text-3xl md:text-5xl font-semibold tracking-tight">
            {greeting()}, <span className="text-gradient">{name}</span>
          </h1>
          <p className="mt-2 text-sm md:text-base text-muted-foreground">What would you like to do today?</p>
        </div>

        <div className="mx-auto max-w-2xl">
          <div className="group relative rounded-2xl border border-border bg-card shadow-elevated transition-all focus-within:border-primary/50 focus-within:shadow-glow">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Ask Arvo anything..."
              className="min-h-[100px] resize-none border-0 bg-transparent px-5 pt-4 pb-12 text-sm focus-visible:ring-0"
            />
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
              <Button size="icon" className="h-8 w-8 rounded-lg" onClick={submit} disabled={!prompt.trim()}>
                <ArrowUp className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {heroExamples.map((ex) => (
              <button
                key={ex}
                onClick={() => setPrompt(ex)}
                className="rounded-full border border-border/60 bg-card/60 px-3 py-1 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((a) => (
            <button
              key={a.title}
              onClick={() => navigate({ to: a.path })}
              className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/40 hover:-translate-y-0.5"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${a.color} opacity-0 group-hover:opacity-100 transition-opacity`} />
              <div className="relative">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-muted">
                  <a.icon className="h-4 w-4" />
                </div>
                <h3 className="mt-3 text-sm font-medium">{a.title}</h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{a.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* CONTINUE WORKING + BRIEFING */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Continue working</h2>
            <Link to="/projects" className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.map((p) => (
              <div key={p.id} className="group rounded-xl border border-border bg-card p-4 hover:border-primary/40 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-lg">{p.icon}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{p.description}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[10px] capitalize shrink-0">{p.status}</Badge>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-[11px] mb-1.5">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-mono">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-1" />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground font-mono">Updated {p.updatedAt}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[11px] opacity-60 group-hover:opacity-100"
                    onClick={() => { toast(`Opening ${p.name}`); navigate({ to: "/projects" }); }}
                  >
                    Open <ArrowRight className="ml-1 h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* DAILY BRIEFING */}
        <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium">Daily briefing</h3>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={refreshBriefing} disabled={refreshing}>
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">Synthesized {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
          <div className="mt-4 space-y-2.5">
            {refreshing ? (
              <>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
                <Skeleton className="h-4 w-3/4" />
              </>
            ) : (
              briefing.map((b, i) => (
                <div key={i} className="flex gap-2 text-xs leading-relaxed">
                  <span className="text-primary mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" />
                  <span>{b}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* RECENT ACTIVITY */}
      <section>
        <h2 className="text-sm font-medium mb-3">Recent activity</h2>
        <div className="rounded-xl border border-border bg-card divide-y divide-border max-h-[400px] overflow-y-auto">
          {initialActivity.map((a) => {
            const Icon = activityIcon(a.kind);
            return (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3 hover:bg-accent/30 transition-colors">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <p className="flex-1 min-w-0 text-xs">
                  <span className="text-muted-foreground">You {a.text} </span>
                  <span className="font-medium">{a.target}</span>
                </p>
                <span className="text-[10px] text-muted-foreground font-mono">{a.time}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function EmptyState() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-primary/30 to-primary/0 ring-1 ring-inset ring-primary/20">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Let's build something.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your workspace is empty. Create your first project to get started.</p>
        <Button className="mt-6 gap-2" onClick={() => { toast.success("Project created"); navigate({ to: "/projects" }); }}>
          <Plus className="h-4 w-4" /> Create First Project
        </Button>
      </div>
    </div>
  );
}
