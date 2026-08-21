import { Progress } from "@/shared/ui/progress";
import { focusBlocks } from "../data/dashboard.mock";

export function FocusPanel() {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="text-sm font-medium">Today's focus</h3>
      <p className="text-xs text-muted-foreground">3 deep work blocks scheduled</p>
      <div className="mt-5 space-y-4">
        {focusBlocks.map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-xs mb-1.5">
              <span>{b.label}</span>
              <span className="text-muted-foreground font-mono">{b.value}%</span>
            </div>
            <Progress value={b.value} className="h-1.5" />
          </div>
        ))}
      </div>
    </div>
  );
}
