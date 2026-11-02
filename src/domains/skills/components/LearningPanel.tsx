import { Plus } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { learning } from "../data/skills.mock";

export function LearningPanel() {
  return (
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
        <Button disabled title="Adding resources is unavailable in this fixed sample." variant="outline" size="sm" className="w-full h-8 gap-1.5 text-xs"><Plus className="h-3 w-3" /> Add resource</Button>
      </div>
    </div>
  );
}
