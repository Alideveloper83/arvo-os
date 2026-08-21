import { ArrowUpRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { dashboardActivity } from "../data/dashboard.mock";

export function DashboardActivityFeed() {
  return (
    <div className="lg:col-span-2 rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h3 className="text-sm font-medium">Recent activity</h3>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">View all <ArrowUpRight className="h-3 w-3" /></Button>
      </div>
      <div className="divide-y divide-border">
        {dashboardActivity.map((a) => (
          <div key={a.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/30 transition-colors">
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
  );
}
