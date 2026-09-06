import { skillSummary } from "../data/skills.mock";

export function SkillsSummary() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {skillSummary.map((s) => (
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
  );
}
