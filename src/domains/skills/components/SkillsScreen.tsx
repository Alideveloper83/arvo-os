import { Plus } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { LearningPanel } from "./LearningPanel";
import { SkillGraph } from "./SkillGraph";
import { SkillsSummary } from "./SkillsSummary";

export function SkillsScreen() {
  return (
    <div>
      <PageHeader
        title="Skills"
        description="A fixed sample skill profile — this build records no practice, XP or progress of its own."
        actions={<Button disabled title="Adding skills is unavailable in this fixed sample." size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> Add skill</Button>}
      />
      <div className="p-6 space-y-6">
        <SkillsSummary />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <SkillGraph />
          <LearningPanel />
        </div>
      </div>
    </div>
  );
}
