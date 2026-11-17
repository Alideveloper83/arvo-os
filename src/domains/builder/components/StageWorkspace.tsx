import { toast } from "sonner";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { MoreHorizontal } from "lucide-react";
import { artifacts } from "../data/builder-config";
import { ArtifactGrid } from "./ArtifactGrid";
import type { BuilderState } from "../hooks/useBuilderState";

export function StageWorkspace({ state }: { state: BuilderState }) {
  const { current, active, stagesState, setArtifactPreview } = state;
  const items = artifacts[active];

  if (!current) {
    return (
      <section className="rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm font-medium">No build stages recorded</p>
        <p className="mt-1 text-xs text-muted-foreground">Connect a build provider to populate this workspace.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-gradient-to-r from-primary/[0.03] to-transparent">
        <div className="flex items-center gap-3">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
            <current.icon className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Stage {stagesState.findIndex(s => s.id === active) + 1}</span>
              <span className="text-muted-foreground">·</span>
              <h3 className="text-sm font-semibold">{current.name}</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">{current.owner} · {current.task}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px]">{current.progress}%</Badge>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => toast("Stage options — coming soon")}>
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="p-4">
        {items.length ? (
          <ArtifactGrid items={items} onPreview={setArtifactPreview} />
        ) : (
          <div className="py-14 text-center">
            <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-muted/60 text-muted-foreground">
              <current.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-medium">Waiting to start</p>
            <p className="mt-1 text-xs text-muted-foreground">This stage will unlock once {stagesState[stagesState.findIndex(s => s.id === active) - 1]?.name ?? "the previous stage"} completes.</p>
          </div>
        )}
      </div>
    </section>
  );
}
