import type { ProfileStat } from "../types/profile.types";

interface ProfileStatsProps {
  stats: ProfileStat[];
}

export function ProfileStats({ stats }: ProfileStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {stats.map((s) => (
        <div key={s.label} className="rounded-lg border border-border bg-card px-3 py-3">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            <s.Icon className="h-3 w-3" /> {s.label}
          </div>
          <p className="mt-1 text-xl font-semibold tabular-nums">{s.value}</p>
        </div>
      ))}
    </div>
  );
}
