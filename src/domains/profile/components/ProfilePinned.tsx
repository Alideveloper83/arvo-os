import { Link } from "@tanstack/react-router";
import { Badge } from "@/shared/ui/badge";
import { useProjectSnapshots, type Project } from "@/app/read-models";

interface ProfilePinnedProps {
  pins: Project[];
}

export function ProfilePinned({ pins }: ProfilePinnedProps) {
  const snapshots = useProjectSnapshots();
  const byId = new Map(snapshots.map((s) => [s.project.id, s]));
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">Pinned</h3>
      {pins.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {pins.map((p) => {
            const s = byId.get(p.id);
            return (
            <Link key={p.id} to="/projects/$id" params={{ id: p.id }}
              className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3 hover:border-foreground/20 transition-colors min-w-0">
              <span className="text-lg shrink-0">{p.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-[11px] text-muted-foreground truncate">{s?.currentTask ?? (s && s.tasksTotal === 0 ? "No tasks yet" : "Nothing in progress")}</p>
              </div>
              <Badge variant="outline" className="text-[10px] shrink-0">{s?.stage}</Badge>
            </Link>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground py-4 text-center">No pinned projects yet.</p>
      )}
    </section>
  );
}
