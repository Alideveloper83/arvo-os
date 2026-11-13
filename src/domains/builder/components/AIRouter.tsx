import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { cn } from "@/shared/utils/cn";
import { Wand2, Command, CornerDownLeft, Send, Sparkles, X } from "lucide-react";
import { models } from "../data/builder-config";
import type { BuilderState } from "../hooks/useBuilderState";
import type { useBuilderActions } from "../hooks/useBuilderActions";

export function AIRouter({ state, actions }: { state: BuilderState; actions: ReturnType<typeof useBuilderActions> }) {
  const { prompt, setPrompt, selectedModel, setSelectedModel, routing, setRouting } = state;
  const { routeTask } = actions;

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <Wand2 className="h-3.5 w-3.5 text-primary" />
          <h3 className="text-xs font-medium uppercase tracking-widest">AI Router</h3>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
          <Command className="h-2.5 w-2.5" /> + <CornerDownLeft className="h-2.5 w-2.5" /> to run
        </span>
      </div>
      <div className="p-4">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); routeTask(); } }}
          placeholder="Describe what you need. Example: Generate a responsive onboarding flow for first-time users using our design system."
          className="resize-none text-sm min-h-[84px] bg-background border-border/60 focus-visible:ring-primary/20"
        />
        <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-wrap items-center gap-1">
            {models.map((m) => {
              const sel = m.name === selectedModel;
              return (
                <Tooltip key={m.name}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setSelectedModel(m.name)}
                      className={cn(
                        "h-7 rounded-md px-2.5 text-[11px] font-mono border transition-all",
                        sel ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-background hover:border-foreground/20 text-muted-foreground",
                        m.name === "Auto" && sel && "bg-gradient-to-r from-primary/15 to-primary/5",
                      )}
                    >
                      {m.name === "Auto" && <Sparkles className="inline h-2.5 w-2.5 mr-1 -mt-0.5" />}
                      {m.name}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-[10px]">{m.hint}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={routeTask}>
            <Send className="h-3 w-3" /> Route task
          </Button>
        </div>
        {routing && (
          <div className="mt-3 rounded-lg border border-primary/30 bg-primary/[0.04] p-3 flex items-start gap-2.5">
            <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium">Routed to <span className="text-primary">{routing.model}</span></p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{routing.why}</p>
            </div>
            <button onClick={() => setRouting(null)} className="text-muted-foreground hover:text-foreground">
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
