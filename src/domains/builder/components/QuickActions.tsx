import { Loader2, RefreshCw, GitBranch, ArrowRight, Rocket, Zap } from "lucide-react";
import { SidePanel } from "./SidePanel";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

const quickActionItems = [
  { l: "Regenerate", i: RefreshCw },
  { l: "Snapshot", i: GitBranch },
  { l: "Share", i: ArrowRight },
  { l: "Deploy", i: Rocket },
];

export function QuickActions({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { busy } = state;
  const { runQuickAction } = actions;

  return (
    <SidePanel title="Quick Actions" icon={Zap}>
      <div className="grid grid-cols-2 gap-1.5">
        {quickActionItems.map((q) => (
          <button key={q.l} onClick={() => runQuickAction(q.l)} disabled={busy === q.l}
            className="flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2 py-1.5 text-[11px] hover:border-foreground/20 disabled:opacity-60">
            {busy === q.l ? <Loader2 className="h-3 w-3 animate-spin text-primary" /> : <q.i className="h-3 w-3 text-muted-foreground" />} {q.l}
          </button>
        ))}
      </div>
    </SidePanel>
  );
}
