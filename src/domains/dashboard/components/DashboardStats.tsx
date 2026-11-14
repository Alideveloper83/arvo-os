import { CheckSquare, Clock, FolderKanban, Sparkles } from "lucide-react";

const cards = [
  ["Active projects", "0", FolderKanban],
  ["Tasks completed", "0", CheckSquare],
  ["AI runs", "Unavailable", Sparkles],
  ["Focus time", "Unavailable", Clock],
] as const;

export function DashboardStats() {
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{cards.map(([label, value, Icon]) => (
    <div key={label} className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{label}</span><Icon className="h-3.5 w-3.5 text-muted-foreground" /></div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      <p className="mt-1 text-[10px] text-muted-foreground">No recorded activity yet.</p>
    </div>
  ))}</div>;
}

