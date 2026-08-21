import { Zap } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { DashboardStats } from "./DashboardStats";
import { ActivityChart } from "./ActivityChart";
import { FocusPanel } from "./FocusPanel";
import { DashboardActivityFeed } from "./DashboardActivityFeed";
import { AiSuggestions } from "./AiSuggestions";

export function DashboardScreen() {
  return (
    <div>
      <PageHeader
        title="Good morning, Alex"
        description="Here's what's happening across your workspace today."
        actions={<Button size="sm" className="h-8 gap-1.5"><Zap className="h-3.5 w-3.5" /> Run agent</Button>}
      />

      <div className="p-6 space-y-6">
        <DashboardStats />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <ActivityChart />
          <FocusPanel />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <DashboardActivityFeed />
          <AiSuggestions />
        </div>
      </div>
    </div>
  );
}
