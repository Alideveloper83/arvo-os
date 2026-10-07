import { Sparkles, ChevronRight } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { SidePanel } from "./SidePanel";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

export function Recommendations({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { recos, savedRecos } = state;
  const { acceptReco, saveReco, dismissReco } = actions;

  return (
    <SidePanel title="AI Recommendations" icon={Sparkles} badge={<Badge variant="outline" className="text-[9px] h-4 font-mono">Demo</Badge>}>
      <div className="space-y-0.5">
        {recos.map(r => (
          <div key={r.id} className="group rounded-md px-2.5 py-2 hover:bg-accent/40 transition-colors">
            <div className="flex items-start gap-2">
              <ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />
              <p className="flex-1 text-[11px] leading-relaxed text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: r.text.replace(/\*\*(.+?)\*\*/g, '<b class="text-foreground">$1</b>') }} />
            </div>
            <div className="mt-1.5 pl-5 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="text-[10px] text-primary hover:underline" onClick={() => acceptReco(r.id)}>Accept</button>
              <button className="text-[10px] text-muted-foreground hover:text-foreground" onClick={() => saveReco(r.id)}>Save</button>
              <button className="text-[10px] text-muted-foreground hover:text-destructive" onClick={() => dismissReco(r.id)}>Dismiss</button>
            </div>
          </div>
        ))}
        {recos.length === 0 && (
          <p className="px-2.5 py-3 text-[11px] text-muted-foreground">
            {savedRecos.length > 0 ? `${savedRecos.length} saved for later.` : "All caught up."}
          </p>
        )}
      </div>
    </SidePanel>
  );
}
