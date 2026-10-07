import { cn } from "@/shared/utils/cn";
import { Badge } from "@/shared/ui/badge";
import { Boxes } from "lucide-react";
import { SidePanel } from "./SidePanel";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

export function ConnectedTools({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { toolsState } = state;
  const { toggleTool } = actions;

  return (
    <SidePanel title="Connected Tools" icon={Boxes} badge={<Badge variant="outline" className="text-[9px] h-4 font-mono">Demo</Badge>}>
      <div className="space-y-1">
        {toolsState.map((t) => {
          const Icon = t.icon;
          const connected = t.status === "connected";
          return (
            <div key={t.name} className="group flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-accent/30">
              <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium leading-tight">{t.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{connected ? t.meta : "Not connected"}</p>
              </div>
              <button
                onClick={() => toggleTool(t.name)}
                className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground transition-opacity">
                {connected ? "Disconnect" : "Connect"}
              </button>
              <span className={cn(
                "h-1.5 w-1.5 rounded-full shrink-0",
                connected ? "bg-success" : "bg-muted-foreground/40"
              )} />
            </div>
          );
        })}
      </div>
    </SidePanel>
  );
}
