import { toast } from "sonner";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Cpu, Bot } from "lucide-react";
import { AgentCard } from "./AgentCard";
import type { BuilderState } from "../hooks/useBuilderState";

export function AgentOrchestra({ state }: { state: BuilderState }) {
  const { agentsState } = state;
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
        <div className="flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-medium uppercase tracking-widest">AI Orchestra</h3>
          <Badge variant="secondary" className="text-[10px]">{agentsState.length} agents</Badge>
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => toast("Agent library — coming soon")}>
          <Bot className="h-3 w-3" /> Add agent
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border/60">
        {agentsState.map((a) => <AgentCard key={a.name} agent={a} />)}
      </div>
    </section>
  );
}
