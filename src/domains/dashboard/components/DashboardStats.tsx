import { TrendingDown, TrendingUp } from "lucide-react";
import { dashboardStats } from "../data/dashboard.mock";

export function DashboardStats() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {dashboardStats.map((s) => (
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
  );
}
