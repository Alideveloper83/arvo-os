import { GitBranch, CheckSquare, FileText, Sparkles, Activity } from "lucide-react";
import { useActivityFeed } from "@/app/read-models";

export function ProjectActivity() {
  const activity = useActivityFeed();
  const icons: Record<string, typeof GitBranch> = { deploy: GitBranch, task: CheckSquare, doc: FileText, ai: Sparkles, project: Activity };
  return (
    <div className="rounded-xl border border-border bg-card">
      <ul className="divide-y divide-border">
        {activity.map((a) => {
          const Icon = icons[a.kind] || Activity;
          return (
            <li key={a.id} className="px-4 py-3 flex items-center gap-3">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted"><Icon className="h-3.5 w-3.5" /></div>
              <p className="flex-1 text-[12.5px] truncate"><span className="text-muted-foreground">You {a.text} </span><span className="font-medium">{a.target}</span></p>
              <span className="text-[10px] text-muted-foreground font-mono shrink-0">{a.time}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
