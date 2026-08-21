import { Badge } from "@/shared/ui/badge";
import { activitySeries } from "../data/dashboard.mock";

export function ActivityChart() {
  return (
    <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">Activity</h3>
          <p className="text-xs text-muted-foreground">Last 14 days</p>
        </div>
        <Badge variant="secondary" className="text-[10px]">+12% vs last period</Badge>
      </div>
      <div className="mt-6 flex items-end gap-1.5 h-40">
        {activitySeries.map((h, i) => (
          <div key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-primary/40 to-primary hover:from-primary/60 hover:to-primary transition-all" style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted-foreground font-mono">
        <span>Jun 2</span><span>Jun 8</span><span>Jun 15</span>
      </div>
    </div>
  );
}
