import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/utils/cn";
import { Sparkles, Layers, AlertTriangle, Zap, ShieldCheck, ArrowRight, Lightbulb } from "lucide-react";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

function Intel({
  icon: Icon, label, value, sub, tone, cta, onClick,
}: {
  icon: typeof Lightbulb; label: string; value: string; sub: string;
  tone?: "primary" | "warning" | "success"; cta?: boolean; onClick?: () => void;
}) {
  const toneClass =
    tone === "primary" ? "bg-primary/[0.06]" :
    tone === "warning" ? "bg-warning/[0.05]" :
    tone === "success" ? "bg-success/[0.05]" :
    undefined;
  const iconTone =
    tone === "primary" ? "text-primary" :
    tone === "warning" ? "text-warning" :
    tone === "success" ? "text-success" : "text-muted-foreground";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn("w-full text-left bg-card p-3 transition-[filter] hover:brightness-110", toneClass, !onClick && "cursor-default hover:brightness-100")}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn("h-3 w-3", iconTone)} />
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1.5 text-[13px] font-semibold leading-snug">{value}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-[11px] text-muted-foreground truncate">{sub}</p>
        {cta && <ArrowRight className="h-3 w-3 shrink-0 text-primary" />}
      </div>
    </button>
  );
}

export function BuildIntelligence({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { current, setActive } = state;
  const { approveDesignBrief } = actions;

  return (
    <section className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <h2 className="text-xs font-medium uppercase tracking-widest">AI Build Intelligence</h2>
        <Badge variant="outline" className="ml-auto h-5 gap-1 border-primary/30 text-[10px] text-primary">
          <Sparkles className="h-2.5 w-2.5" /> Illustrative
        </Badge>
      </div>
      <div className="grid grid-cols-1 gap-px bg-border/60 sm:grid-cols-2 xl:grid-cols-4">
        <Intel icon={Layers} label="Current stage" value={current.name} sub={`Owned by ${current.owner}`} onClick={() => setActive(current.id)} />
        <Intel icon={AlertTriangle} label="Bottleneck" value="Waiting for UI approval" sub="Design brief · 12m idle" tone="warning" onClick={() => setActive("design")} />
        <Intel icon={Zap} label="Suggested next action" value="Approve Design Brief" sub="Unblocks 3 agents" tone="primary" cta
          onClick={approveDesignBrief} />
        <Intel icon={ShieldCheck} label="Confidence" value="94%" sub="High · scope stable" tone="success" />
      </div>
    </section>
  );
}
