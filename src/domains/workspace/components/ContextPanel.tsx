import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity as ActivityIcon, ArrowUpRight, Bot, BrainCircuit, ChevronRight, Cpu, Folder, Sparkles,
} from "lucide-react";
import {
  bucketActivity,
  useProjectAgents,
  useProjectKnowledge,
  useProjectMemory,
  useProjectSnapshot,
  useSystemActivity,
} from "@/app/read-models";
import { timeAgo } from "@/shared/utils/time";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { Progress } from "@/shared/ui/progress";
import { ScrollArea } from "@/shared/ui/scroll-area";
import type { AgentStatus } from "@/domains/agents";
import { AI_MODES } from "../data/workspace.mock";
import type { AiMode } from "../types/workspace.types";

type ProjectSection = "tasks" | "knowledge" | "memory" | "agents" | "activity";

/** Dot accents for the canonical agent lifecycle — mirrors the Forge orchestra,
 *  so an idle or paused agent can never read as if it were working. */
const STATUS_DOT: Record<AgentStatus, string> = {
  active: "bg-success",
  idle: "bg-muted-foreground/50",
  paused: "bg-warning/80",
  draft: "border border-muted-foreground/60 bg-transparent",
};

const BUCKET_LABEL: Record<string, string> = {
  today: "Today", yesterday: "Yesterday", week: "This week", older: "Earlier",
};

function IDESection({ section, icon: Icon, label, count, defaultOpen, children }: {
  section: string; icon: typeof Folder; label: string; count?: number; defaultOpen?: boolean; children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} data-section={section} className="border-b border-border/60 last:border-b-0">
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

function KV({ k, v, unavailable }: { k: string; v: string; unavailable?: boolean }) {
  return (
    <div className="flex items-center justify-between px-3.5 py-1 text-[11px] gap-2">
      <span className="text-muted-foreground shrink-0">{k}</span>
      <span className={`font-mono tabular-nums truncate ${unavailable ? "text-muted-foreground/60 italic" : "text-foreground/85"}`}>{v}</span>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-3.5 py-1 text-[11px] leading-snug text-muted-foreground">{children}</p>;
}

function PanelRow({ id, section, label, meta }: { id: string; section: ProjectSection; label: string; meta: string }) {
  return (
    <Link
      to="/projects/$id/$section"
      params={{ id, section }}
      className="flex w-full items-center gap-2 px-3.5 py-1.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
    >
      <span className="truncate text-[11.5px]">{label}</span>
      <span className="ml-auto shrink-0 font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground/70">{meta}</span>
    </Link>
  );
}

/**
 * Right-hand context rail. Every number, name and event here is derived from the
 * Project Registry through the application read models; metrics ArVO has not
 * measured are shown as unavailable rather than estimated.
 */
export function ContextPanel({ projectId, projectName, model, mode }: {
  projectId?: string; projectName?: string; model: string; mode: AiMode;
}) {
  const scope = projectId ?? "";
  const snapshot = useProjectSnapshot(scope);
  const agents = useProjectAgents(scope);
  const knowledge = useProjectKnowledge(scope);
  const memory = useProjectMemory(scope);
  const activity = useSystemActivity(projectId);

  const modeLabel = AI_MODES.find((m) => m.id === mode)?.label ?? mode;
  const buckets = useMemo(() => bucketActivity(activity.slice(0, 8)), [activity]);

  const suggestion = useMemo(() => {
    if (!projectId || !snapshot) return null;
    if (snapshot.tasksTotal === 0) return { label: "Create the first task", reason: "This project has no tasks yet.", section: "tasks" as ProjectSection };
    if (snapshot.tasksOpen > 0) return {
      label: `Review ${snapshot.tasksOpen} open task${snapshot.tasksOpen === 1 ? "" : "s"}`,
      reason: `${snapshot.tasksDone} of ${snapshot.tasksTotal} tasks are done.`,
      section: "tasks" as ProjectSection,
    };
    if (snapshot.knowledgeCount === 0) return { label: "Add project knowledge", reason: "No documents, links or decisions recorded.", section: "knowledge" as ProjectSection };
    if (snapshot.memoryActive === 0) return { label: "Record a project memory", reason: "Nothing stored in project memory yet.", section: "memory" as ProjectSection };
    if (snapshot.agentsTotal === 0) return { label: "Set up project agents", reason: "No agents scoped to this project.", section: "agents" as ProjectSection };
    return { label: "Review recent activity", reason: "All tasks are done — check what changed.", section: "activity" as ProjectSection };
  }, [projectId, snapshot]);

  return (
    <div data-slot="context-panel" className="flex h-full w-full flex-col">
      <div className="px-4 pt-4 pb-3 border-b border-border shrink-0">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Project Context</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-base">🧠</span>
          <p className="text-sm font-medium truncate">{snapshot?.project.name ?? projectName ?? "No project selected"}</p>
        </div>
        {projectId && snapshot ? (
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Completion</span>
              <span className="font-mono tabular-nums">
                {snapshot.progress === null ? "No tasks yet" : `${snapshot.progress}%`}
              </span>
            </div>
            {snapshot.progress !== null && <Progress value={snapshot.progress} className="h-1" />}
            <p className="text-[10px] text-muted-foreground/70">
              {snapshot.tasksDone} of {snapshot.tasksTotal} tasks done
            </p>
          </div>
        ) : (
          <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
            Context is per project — open a project workspace to see its tasks, knowledge and activity.
          </p>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="py-1">
          {projectId && suggestion && (
            <div className="px-3 pt-3 pb-2">
              <Link
                to="/projects/$id/$section"
                params={{ id: projectId, section: suggestion.section }}
                className="group block w-full rounded-xl border border-primary/30 bg-gradient-to-br from-primary/15 to-primary/5 p-3 text-left transition-all hover:from-primary/20 hover:to-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-primary/90 font-mono">
                  <Sparkles className="h-3 w-3" /> Suggested next
                </div>
                <p className="mt-1 text-[13px] font-medium leading-snug">{suggestion.label}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{suggestion.reason}</p>
                <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary font-medium">
                  Open <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Link>
            </div>
          )}

          <IDESection section="runtime" icon={Cpu} label="Runtime" defaultOpen>
            <KV k="Model" v={model} />
            <KV k="Mode" v={modeLabel} />
            <KV k="Tokens" v="Not measured" unavailable />
            <KV k="Latency" v="Not measured" unavailable />
          </IDESection>

          {!projectId && (
            <p className="px-3.5 py-3 text-[11px] leading-snug text-muted-foreground">
              Tasks, knowledge, memory and activity are scoped to a project — open a project workspace to see them here.
            </p>
          )}

          {projectId && (
            <>
              <IDESection section="agents" icon={Bot} label="Agents" defaultOpen count={agents.length}>
                {agents.length === 0 ? (
                  <Empty>No agents scoped to this project yet.</Empty>
                ) : (
                  <div className="px-2 space-y-0.5">
                    {agents.map((a) => (
                      <Link
                        key={a.id}
                        to="/projects/$id/$section"
                        params={{ id: scope, section: "agents" }}
                        className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[a.status]}`} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11.5px] truncate leading-tight text-foreground/85">{a.name}</p>
                          <p className="text-[10px] text-muted-foreground truncate leading-tight">{a.specialization || a.role}</p>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-mono">{a.status}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </IDESection>

              <IDESection section="knowledge" icon={Folder} label="Knowledge" defaultOpen count={knowledge.length}>
                {knowledge.length === 0 ? (
                  <Empty>No knowledge recorded for this project yet.</Empty>
                ) : (
                  <>
                    {knowledge.slice(0, 8).map((k) => (
                      <PanelRow key={k.id} id={scope} section="knowledge" label={k.title} meta={timeAgo(k.updatedAt)} />
                    ))}
                    {knowledge.length > 8 && (
                      <p className="px-3.5 pt-1 text-[10px] text-muted-foreground/70">
                        +{knowledge.length - 8} more in the knowledge base
                      </p>
                    )}
                  </>
                )}
              </IDESection>

              <IDESection section="activity" icon={ActivityIcon} label="Activity" defaultOpen count={activity.length}>
                {buckets.length === 0 ? (
                  <Empty>No activity yet — events appear as tasks, knowledge and agents change.</Empty>
                ) : (
                  <div className="px-3.5 pb-1 space-y-2.5">
                    {buckets.map((g) => (
                      <div key={g.bucket}>
                        <p className="text-[9.5px] uppercase tracking-widest text-muted-foreground/80 font-mono mb-1">
                          {BUCKET_LABEL[g.bucket]}
                        </p>
                        <ul className="space-y-1.5 border-l border-border pl-3">
                          {g.items.map((e) => (
                            <li key={e.id} className="flex items-start gap-2">
                              <span className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${e.origin === "agent" ? "bg-primary" : "bg-muted-foreground/50"}`} aria-hidden="true" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px] leading-tight text-foreground/85">
                                  {e.origin === "agent" ? e.agent : "Arvo"} {e.text}
                                </p>
                                <p className="truncate text-[10.5px] text-muted-foreground leading-snug">{e.target}</p>
                              </div>
                              <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground/60">{timeAgo(e.at)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </IDESection>

              <IDESection section="memory" icon={BrainCircuit} label="Memory" count={memory.length}>
                {memory.length === 0 ? (
                  <Empty>Nothing stored in this project's memory yet.</Empty>
                ) : (
                  <>
                    {memory.slice(0, 6).map((m) => (
                      <PanelRow key={m.id} id={scope} section="memory" label={m.title} meta={m.type} />
                    ))}
                    {memory.length > 6 && (
                      <p className="px-3.5 pt-1 text-[10px] text-muted-foreground/70">
                        +{memory.length - 6} more in the memory center
                      </p>
                    )}
                  </>
                )}
              </IDESection>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
