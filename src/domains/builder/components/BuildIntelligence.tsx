import { toast } from "sonner";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/utils/cn";
import { Sparkles, Radio, Layers, AlertTriangle, Zap, ShieldCheck, ArrowRight, Lightbulb } from "lucide-react";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

function Intel({
  icon: Icon, label, value, sub, tone, cta, onClick,
}: {
  icon: typeof Lightbulb; label: string; value: string; sub: string;
  tone?: "primary" | "warning" | "success"; cta?: boolean; onClick?: () => void;
}) {
  const toneClass =
    tone === "primary" ? "border-primary/40 bg-primary/[0.05]" :
    tone === "warning" ? "border-amber-400/30 bg-amber-400/[0.04]" :
    tone === "success" ? "border-emerald-400/30 bg-emerald-400/[0.04]" :
    "border-border bg-background/40";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn("text-left w-full rounded-xl border p-3.5 transition-colors", toneClass, onClick && "hover:brightness-110 cursor-pointer")}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn(
          "h-3 w-3",
          tone === "primary" ? "text-primary" :
          tone === "warning" ? "text-amber-400" :
          tone === "success" ? "text-emerald-400" : "text-muted-foreground",
        )} />
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{label}</p>
      </div>
      <p className="mt-2 text-sm font-semibold leading-tight">{value}</p>
      <div className="mt-1 flex items-center justify-between">
        <p className="text-[11px] text-muted-foreground">{sub}</p>
        {cta && <ArrowRight className="h-3 w-3 text-primary" />}
      </div>
    </button>
  );
}

export function BuildIntelligence({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { current, setActive } = state;
  const { approveDesignBrief } = actions;

  return (
    <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.04] via-transparent to-transparent p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="grid h-6 w-6 place-items-center rounded-md bg-primary/15 text-primary">
          <Sparkles className="h-3 w-3" />
        </div>
        <h2 className="text-xs font-medium uppercase tracking-widest">AI Build Intelligence</h2>
        <Badge variant="outline" className="ml-auto text-[10px] gap-1 border-primary/30 text-primary">
          <Radio className="h-2.5 w-2.5" /> Live
        </Badge>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Intel icon={Layers} label="Current stage" value={current.name} sub={`Owned by ${current.owner}`} onClick={() => setActive(current.id)} />
        <Intel icon={AlertTriangle} label="Bottleneck" value="Waiting for UI approval" sub="Design brief · 12m idle" tone="warning" onClick={() => setActive("design")} />
        <Intel icon={Zap} label="Suggested next action" value="Approve Design Brief" sub="Unblocks 3 agents" tone="primary" cta
          onClick={approveDesignBrief} />
        <Intel icon={ShieldCheck} label="Confidence" value="94%" sub="High · scope stable" tone="success" />
      </div>
    </section>
  );
}
