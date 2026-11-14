import { PageHeader } from "@/shared/components/page-header";
import { DashboardStats } from "./DashboardStats";
import { ActivityChart } from "./ActivityChart";
import { FocusPanel } from "./FocusPanel";
import { DashboardActivityFeed } from "./DashboardActivityFeed";
import { AiSuggestions } from "./AiSuggestions";

export function DashboardScreen() {
  return (
    <div>
      <PageHeader
        title="Overview"
        description="Your recorded workspace activity."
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
