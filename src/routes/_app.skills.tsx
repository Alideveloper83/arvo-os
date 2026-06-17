import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, TrendingUp, Award, Target } from "lucide-react";

export const Route = createFileRoute("/_app/skills")({
  head: () => ({ meta: [{ title: "Skills — Arvo" }] }),
  component: SkillsPage,
});

const skills = [
  { name: "React & TypeScript", level: 92, xp: 4820, tier: "Expert", category: "Engineering", trend: "+12" },
  { name: "System design", level: 78, xp: 3200, tier: "Advanced", category: "Engineering", trend: "+8" },
  { name: "Prompt engineering", level: 86, xp: 4100, tier: "Advanced", category: "AI", trend: "+24" },
  { name: "Product strategy", level: 64, xp: 2400, tier: "Intermediate", category: "Product", trend: "+5" },
  { name: "UI/UX design", level: 71, xp: 2900, tier: "Advanced", category: "Design", trend: "+9" },
  { name: "Go", level: 38, xp: 1100, tier: "Beginner", category: "Engineering", trend: "+18" },
];

const learning = [
  { title: "Rust for TypeScript devs", progress: 45, source: "Book" },
  { title: "Designing data-intensive applications", progress: 72, source: "Book" },
  { title: "Building agentic systems", progress: 28, source: "Course" },
];

function SkillsPage() {
  return (
    <div>
      <PageHeader
        title="Skills"
        description="Track what you know, what you're learning, and what's next."
        actions={<Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> Add skill</Button>}
      />
      <div className="p-6 space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: "Total XP", value: "18,520", icon: Award, sub: "Level 24" },
            { label: "Skills tracked", value: "14", icon: Target, sub: "3 at expert" },
            { label: "This week", value: "+76 XP", icon: TrendingUp, sub: "+12% vs last week" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <s.icon className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight">{s.value}</div>
              <p className="text-[11px] text-muted-foreground mt-0.5">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Skill list */}
          <div className="lg:col-span-2 rounded-xl border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-medium">Your skill graph</h3>
              <p className="text-xs text-muted-foreground">Sorted by level</p>
            </div>
            <div className="divide-y divide-border">
              {skills.map((s) => (
                <div key={s.name} className="px-5 py-4 hover:bg-accent/20 transition-colors">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{s.name}</span>
                        <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{s.category}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{s.tier} · {s.xp.toLocaleString()} XP</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono">{s.level}</div>
                      <div className="text-[10px] text-success">{s.trend}</div>
                    </div>
                  </div>
                  <Progress value={s.level} className="h-1.5" />
                </div>
              ))}
            </div>
          </div>

          {/* Learning */}
          <div className="rounded-xl border border-border bg-card">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-medium">Currently learning</h3>
            </div>
            <div className="p-4 space-y-3">
              {learning.map((l) => (
                <div key={l.title} className="rounded-lg border border-border bg-background/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium leading-snug">{l.title}</p>
                    <Badge variant="outline" className="text-[9px] h-4 px-1">{l.source}</Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={l.progress} className="h-1 flex-1" />
                    <span className="text-[10px] font-mono text-muted-foreground">{l.progress}%</span>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" className="w-full h-8 gap-1.5 text-xs"><Plus className="h-3 w-3" /> Add resource</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
