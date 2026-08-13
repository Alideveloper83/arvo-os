import { toast } from "sonner";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/shared/ui/context-menu";
import { cn } from "@/shared/utils/cn";
import { TerminalSquare, ArrowRight, Eye, FileText, Copy, RefreshCw } from "lucide-react";
import { agentTone } from "../data/agents.mock";
import type { BuilderState } from "../hooks/useBuilderState";

export function BuildActivity({ state }: { state: BuilderState }) {
  const { activityState } = state;
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
        <div className="flex items-center gap-2">
          <TerminalSquare className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-medium uppercase tracking-widest">Activity</h3>
          <Badge variant="secondary" className="text-[10px]">{activityState.length}</Badge>
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => toast("Full activity log — coming soon")}>
          Full log <ArrowRight className="h-3 w-3" />
        </Button>
      </div>
      <div className="divide-y divide-border max-h-80 overflow-y-auto">
        {activityState.map((e, i) => (
          <ContextMenu key={i}>
            <ContextMenuTrigger asChild>
              <div className="flex items-center gap-3 px-5 py-2.5 hover:bg-accent/20 transition-colors min-w-0">
                <span className="font-mono text-[10px] text-muted-foreground w-10 shrink-0">{e.time}</span>
                <div className={cn("h-1.5 w-1.5 rounded-full shrink-0", agentTone[e.tone].split(" ").find(c => c.startsWith("bg-")))} />
                <Badge variant="outline" className="text-[10px] h-5 font-mono shrink-0">{e.agent}</Badge>
                <p className="flex-1 text-xs truncate text-foreground/90">{e.text}</p>
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-48">
              <ContextMenuItem onClick={() => toast(`Details for ${e.agent}`)}><Eye className="mr-2 h-3.5 w-3.5" /><span className="text-xs">View details</span></ContextMenuItem>
              <ContextMenuItem onClick={() => toast(`Opening artifact for ${e.agent}`)}><FileText className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Open related artifact</span></ContextMenuItem>
              <ContextMenuItem onClick={() => { navigator.clipboard?.writeText(`${e.time} ${e.agent}: ${e.text}`); toast.success("Log copied"); }}><Copy className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Copy log</span></ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onClick={() => toast.success(`Retrying ${e.agent}`)}><RefreshCw className="mr-2 h-3.5 w-3.5" /><span className="text-xs">Retry task</span></ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>
    </section>
  );
}
