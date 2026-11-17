import { cn } from "@/shared/utils/cn";
import { Sparkles, ArrowRight, Lightbulb } from "lucide-react";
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
  void actions;

  return (
    <section className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <h2 className="text-xs font-medium uppercase tracking-widest">AI Build Intelligence</h2>
      </div>
      <div className="p-4 text-xs text-muted-foreground">
        No build intelligence is available until a real build provider records stages, activity, and recommendations.
      </div>
    </section>
  );
}
