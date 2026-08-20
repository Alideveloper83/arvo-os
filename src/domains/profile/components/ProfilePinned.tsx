import { Link } from "@tanstack/react-router";
import { Badge } from "@/shared/ui/badge";
import type { Project } from "@/domains/projects";

interface ProfilePinnedProps {
  pins: Project[];
}

export function ProfilePinned({ pins }: ProfilePinnedProps) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">Pinned</h3>
      {pins.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {pins.map((p) => (
            <Link key={p.id} to="/projects/$id" params={{ id: p.id }}
              className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/40 p-3 hover:border-foreground/20 transition-colors min-w-0">
              <span className="text-lg shrink-0">{p.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-[11px] text-muted-foreground truncate">{p.currentTask}</p>
              </div>
              <Badge variant="outline" className="text-[10px] shrink-0">{p.stage}</Badge>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground py-4 text-center">No pinned projects yet.</p>
      )}
    </section>
  );
}
