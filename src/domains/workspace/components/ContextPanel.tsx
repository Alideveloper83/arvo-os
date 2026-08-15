import {
  Sparkles, ArrowUpRight, Cpu, HeartPulse, Target, Circle, Bot, Folder,
  Activity as ActivityIcon, BookOpen, ChevronRight, CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { Progress } from "@/shared/ui/progress";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { AgentStatusDot } from "./AgentStatusDot";
import { AI_MODES, RESOURCES, TIMELINE, HEALTH_METRICS, MISSING, CONTEXT_MEMORY_ENTRIES, GOALS } from "../data/workspace.mock";
import { suggestNextAction } from "../utils/workspace.utils";
import type { Agent, AiMode, TimelineEvent } from "../types/workspace.types";

function IDESection({
  icon: Icon, label, count, defaultOpen, children,
}: { icon: typeof Folder; label: string; count?: number; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="border-b border-border/60 last:border-b-0">
      <CollapsibleTrigger className="group flex w-full items-center gap-1.5 px-3.5 py-2 hover:bg-accent/40 transition-colors">
        <ChevronRight className="h-2.5 w-2.5 text-muted-foreground/60 transition-transform group-data-[state=open]:rotate-90" />
        <Icon className="h-3 w-3 text-muted-foreground" />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
        {count !== undefined && <span className="ml-auto text-[10px] font-mono text-muted-foreground/60 tabular-nums">{count}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-2">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between px-3.5 py-1 text-[11px] gap-2">
      <span className="text-muted-foreground shrink-0">{k}</span>
      <span className="font-mono text-foreground/85 tabular-nums truncate">{v}</span>
    </div>
  );
}

function TimelineList() {
  const groups: Record<"today" | "yesterday" | "earlier", TimelineEvent[]> = { today: [], yesterday: [], earlier: [] };
  TIMELINE.forEach((e) => groups[e.bucket].push(e));
  return (
    <div className="px-3.5 pb-1 space-y-3">
      {(["today", "yesterday", "earlier"] as const).map((b) =>
        groups[b].length ? (
          <div key={b}>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground/80 font-mono mb-1.5">{b}</p>
            <ol className="relative space-y-2 border-l border-border pl-3">
              {groups[b].map((e, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[15px] top-1 grid h-3 w-3 place-items-center rounded-full border ${
                    e.status === "done" ? "border-success bg-success/20" :
                    e.status === "working" ? "border-primary bg-primary/20" :
                    "border-border bg-background"
                  }`}>
                    {e.status === "done" && <CheckCircle2 className="h-2.5 w-2.5 text-success" />}
                    {e.status === "working" && <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground shrink-0">{e.time}</span>
                    <span className="text-[11.5px] font-medium truncate">{e.agent}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{e.action}</p>
                </li>
              ))}
            </ol>
          </div>
        ) : null
      )}
    </div>
  );
}

export function ContextPanel({ project, model, agents, mode }: {
  project?: string; model: string; agents: Agent[]; mode: AiMode;
}) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const nextAction = suggestNextAction(mode);
  const workingCount = agents.filter((a) => a.status === "working" || a.status === "thinking").length;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-4 pt-4 pb-3 border-b border-border shrink-0">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Project Context</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-base">🧠</span>
          <p className="text-sm font-medium truncate">{project ?? "Arvo Platform"}</p>
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Completion</span><span className="font-mono tabular-nums">68%</span>
          </div>
          <Progress value={68} className="h-1" />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="py-1">
          {/* Suggested next action */}
          <div className="px-3 pt-3 pb-2">
            <button
              onClick={() => toast(nextAction.label)}
              className="group w-full rounded-xl border border-primary/30 bg-gradient-to-br from-primary/15 to-primary/5 p-3 text-left hover:from-primary/20 hover:to-primary/10 transition-all"
            >
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-primary/90 font-mono">
                <Sparkles className="h-3 w-3" /> Suggested next
              </div>
              <p className="mt-1 text-[13px] font-medium leading-snug">{nextAction.label}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{nextAction.reason}</p>
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary font-medium">
                Run action <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>
          </div>

          <IDESection icon={Cpu} label="Runtime" defaultOpen>
            <KV k="Model" v={model} />
            <KV k="Mode" v={currentMode.label} />
            <KV k="Tokens" v="12.4k / 200k" />
            <KV k="Latency" v="1.2s" />
          </IDESection>

          <IDESection icon={HeartPulse} label="Project Health" defaultOpen>
            <div className="px-3.5 space-y-2.5 pb-1">
              {HEALTH_METRICS.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className={`font-mono tabular-nums ${m.tone === "success" ? "text-success" : "text-primary"}`}>{m.value}%</span>
                  </div>
                  <Progress value={m.value} className="h-1" />
                </div>
              ))}
              <div className="pt-1.5 flex items-start gap-2">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono mt-0.5">Missing</span>
                <div className="flex flex-wrap gap-1">
                  {MISSING.map((m) => (
                    <span key={m} className="rounded-full border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">{m}</span>
                  ))}
                </div>
              </div>
            </div>
          </IDESection>

          <IDESection icon={Target} label="Goals" count={GOALS.length}>
            <ul className="space-y-1 text-[11.5px] text-foreground/85 px-3.5">
              {GOALS.map((g) => (
                <li key={g} className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> {g}</li>
              ))}
            </ul>
          </IDESection>

          <IDESection icon={Bot} label="Active Agents" defaultOpen count={workingCount || undefined}>
            <div className="px-2 space-y-0.5">
              {agents.map((a) => {
                const emphasized = a.status === "working" || a.status === "thinking";
                return (
                  <div key={a.id} className={`flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors ${emphasized ? "bg-accent/50" : "hover:bg-accent/30"}`}>
                    <AgentStatusDot status={a.status} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-[11.5px] truncate leading-tight ${emphasized ? "font-medium text-foreground" : "text-foreground/80"}`}>{a.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate leading-tight">{a.task ?? a.role}</p>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-mono">{a.status}</span>
                  </div>
                );
              })}
            </div>
          </IDESection>

          <IDESection icon={Folder} label="Resources" count={RESOURCES.length}>
            <div className="space-y-px">
              {RESOURCES.map((r) => {
                const Icon = r.icon;
                return (
                  <button key={r.name} onClick={() => toast(`Opening ${r.name}`)} className="w-full flex items-center gap-2 px-3.5 py-1.5 text-left hover:bg-accent transition-colors">
                    <Icon className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate text-[11.5px]">{r.name}</span>
                    <span className="ml-auto text-[9px] uppercase tracking-wider font-mono text-muted-foreground/70 shrink-0">{r.type}</span>
                  </button>
                );
              })}
            </div>
          </IDESection>

          <IDESection icon={ActivityIcon} label="Timeline" defaultOpen count={TIMELINE.length}>
            <TimelineList />
          </IDESection>

          <IDESection icon={BookOpen} label="Memory" count={CONTEXT_MEMORY_ENTRIES.length}>
            <div className="px-3.5 space-y-1 text-[11px]">
              {CONTEXT_MEMORY_ENTRIES.map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-2">
                  <span className="text-muted-foreground text-[10px] uppercase tracking-wider font-mono w-14 shrink-0">{k}</span>
                  <span className="truncate text-foreground/85">{v}</span>
                </div>
              ))}
            </div>
          </IDESection>
        </div>
      </ScrollArea>
    </div>
  );
}
