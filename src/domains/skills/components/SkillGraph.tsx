import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { skills } from "../data/skills.mock";

export function SkillGraph() {
  return (
    <div className="lg:col-span-2 rounded-xl border border-border bg-card">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-medium">Skill graph</h3>
        <p className="text-xs text-muted-foreground">Sample data — sorted by level</p>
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
  );
}
