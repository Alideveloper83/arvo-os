import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp, TrendingDown, Activity, FolderKanban, CheckSquare, Sparkles,
  ArrowUpRight, Clock, Zap, GitBranch, MessageSquare,
} from "lucide-react";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Arvo" }] }),
  component: Dashboard,
});

const stats = [
  { label: "Active projects", value: "12", delta: "+2", trend: "up", icon: FolderKanban },
  { label: "Tasks completed", value: "184", delta: "+24", trend: "up", icon: CheckSquare },
  { label: "AI runs this week", value: "1,284", delta: "+38%", trend: "up", icon: Sparkles },
  { label: "Focus time", value: "26h", delta: "-2h", trend: "down", icon: Clock },
];

const activity = [
  { user: "AK", action: "deployed", target: "arvo-landing", time: "2m ago", icon: GitBranch },
  { user: "JS", action: "completed", target: "Design review", time: "1h ago", icon: CheckSquare },
  { user: "AI", action: "ran workflow", target: "Weekly digest", time: "2h ago", icon: Sparkles },
  { user: "MC", action: "commented on", target: "Q1 Roadmap", time: "3h ago", icon: MessageSquare },
  { user: "AK", action: "created", target: "Onboarding flow", time: "5h ago", icon: Activity },
];

function Dashboard() {
  return (
    <div>
      <PageHeader
        title="Good morning, Alex"
        description="Here's what's happening across your workspace today."
        actions={<Button size="sm" className="h-8 gap-1.5"><Zap className="h-3.5 w-3.5" /> Run agent</Button>}
      />

      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-4 hover:bg-accent/30 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight">{s.value}</span>
                <span className={`inline-flex items-center gap-0.5 text-[11px] ${s.trend === "up" ? "text-success" : "text-muted-foreground"}`}>
                  {s.trend === "up" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {s.delta}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Activity chart */}
          <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium">Activity</h3>
                <p className="text-xs text-muted-foreground">Last 14 days</p>
              </div>
              <Badge variant="secondary" className="text-[10px]">+12% vs last period</Badge>
            </div>
            <div className="mt-6 flex items-end gap-1.5 h-40">
              {[40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 100, 88, 92].map((h, i) => (
                <div key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-primary/40 to-primary hover:from-primary/60 hover:to-primary transition-all" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-muted-foreground font-mono">
              <span>Jun 2</span><span>Jun 8</span><span>Jun 15</span>
            </div>
          </div>

          {/* Focus */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-medium">Today's focus</h3>
            <p className="text-xs text-muted-foreground">3 deep work blocks scheduled</p>
            <div className="mt-5 space-y-4">
              {[
                { label: "Design", value: 72, color: "bg-primary" },
                { label: "Engineering", value: 45, color: "bg-success" },
                { label: "Meetings", value: 28, color: "bg-warning" },
              ].map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span>{b.label}</span>
                    <span className="text-muted-foreground font-mono">{b.value}%</span>
                  </div>
                  <Progress value={b.value} className="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Activity feed */}
          <div className="lg:col-span-2 rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 className="text-sm font-medium">Recent activity</h3>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">View all <ArrowUpRight className="h-3 w-3" /></Button>
            </div>
            <div className="divide-y divide-border">
              {activity.map((a, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/30 transition-colors">
                  <Avatar className="h-7 w-7"><AvatarFallback className="text-[10px] bg-muted">{a.user}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0 text-sm">
                    <span className="font-medium">{a.user === "AI" ? "Agent" : a.user}</span>
                    <span className="text-muted-foreground"> {a.action} </span>
                    <span className="font-medium">{a.target}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-mono">{a.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5">
            <Sparkles className="h-4 w-4 text-primary" />
            <h3 className="mt-3 text-sm font-medium">AI suggestions</h3>
            <p className="text-xs text-muted-foreground">Personalized for your workflow</p>
            <div className="mt-4 space-y-2">
              {[
                "Summarize this week's PRs",
                "Schedule deep work blocks",
                "Draft your weekly review",
              ].map((s, i) => (
                <button key={i} className="w-full text-left rounded-lg border border-border bg-background/50 px-3 py-2.5 text-xs hover:bg-accent transition-colors flex items-center justify-between group">
                  <span>{s}</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
