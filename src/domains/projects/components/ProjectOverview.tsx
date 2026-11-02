import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  Bot,
  BrainCircuit,
  CheckSquare,
  CircleCheck,
  Clock,
  Hammer,
  MessageSquare,
  Sparkles,
  Target,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { timeAgo } from "@/shared/utils/time";
import {
  agentIdentity,
  useProjectAgents,
  useProjectKnowledge,
  useProjectMemory,
  useProjectSnapshot,
  useProjectTasks,
  useSystemActivity,
} from "@/app/read-models";
import type { Project } from "../types/project.types";

/**
 * Project Overview — the project's command center. Every value is derived
 * from the Task, Agents, Knowledge and Memory stores through the read-model
 * seam; each row links to the domain surface that owns it. No decorative
 * counters, no second state model.
 */

const QUEUE_ORDER = ["IN_PROGRESS", "REVIEW", "TODO", "BACKLOG"];
const PRIORITY_RANK: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const STATUS_LABEL: Record<string, string> = {
  BACKLOG: "Backlog",
  TODO: "To do",
  IN_PROGRESS: "In progress",
  REVIEW: "In review",
};

const TASK_STATUS_DOT: Record<string, string> = {
  BACKLOG: "bg-muted-foreground/40",
  TODO: "bg-muted-foreground",
  IN_PROGRESS: "bg-primary",
  REVIEW: "bg-warning",
  DONE: "bg-success",
};

const AGENT_DOT: Record<string, string> = {
  active: "bg-success",
  idle: "bg-muted-foreground/40",
  paused: "bg-warning",
  draft: "bg-muted-foreground/30",
};

/** Structural views of Task/Agent so this domain never imports another domain's types. */
type TaskLite = {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string;
  assigneeId?: string;
};
type AgentLite = {
  name: string;
  role: string;
  status: string;
  activity: { text: string; at: string }[];
  lastActiveAt?: string;
  assignedTaskIds: string[];
};

function Panel({
  eyebrow,
  icon: Icon,
  action,
  children,
}: {
  eyebrow: string;
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <h3 className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {Icon && <Icon className="h-3 w-3" />}
          {eyebrow}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function StripCell({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="bg-card p-3 text-left transition-colors hover:bg-accent/40">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-[15px] font-semibold leading-none tabular-nums">{value}</p>
    </button>
  );
}

function ViewAll({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[11px] text-primary transition-colors hover:underline"
    >
      {label}
      <ArrowRight className="h-3 w-3" />
    </button>
  );
}

function agentLastSeen(a: AgentLite): string | undefined {
  const configEvent = a.activity.reduce<string | undefined>(
    (max, e) => (!max || e.at > max ? e.at : max),
    undefined,
  );
  if (configEvent && a.lastActiveAt) return configEvent > a.lastActiveAt ? configEvent : a.lastActiveAt;
  return configEvent ?? a.lastActiveAt;
}

function PanelEmpty({ text }: { text: string }) {
  return <p className="px-4 py-5 text-center text-[11.5px] text-muted-foreground">{text}</p>;
}

export function ProjectOverview({ project }: { project: Project }) {
  const navigate = useNavigate();
  const s = useProjectSnapshot(project.id);
  const tasks = useProjectTasks(project.id);
  const agents = useProjectAgents(project.id);
  const knowledge = useProjectKnowledge(project.id);
  const memory = useProjectMemory(project.id);
  const activity = useSystemActivity(project.id);
  if (!s) return null;

  const go = (section: string) =>
    navigate({ to: "/projects/$id/$section", params: { id: project.id, section } });

  // The mission queue: work in flight first, then review, then the prioritised backlog.
  const openTasks = tasks.filter((t) => t.status !== "DONE");
  const queue = [...openTasks].sort((a, b) => {
    const byStatus = QUEUE_ORDER.indexOf(a.status) - QUEUE_ORDER.indexOf(b.status);
    if (byStatus !== 0) return byStatus;
    const byPriority = (PRIORITY_RANK[a.priority] ?? 4) - (PRIORITY_RANK[b.priority] ?? 4);
    if (byPriority !== 0) return byPriority;
    return (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31");
  });
  const mission = queue[0];
  const next = queue[1];

  const today = new Date().toISOString().slice(0, 10);
  const overdue = openTasks.filter((t) => t.dueDate && t.dueDate < today);
  const reviewCount = tasks.filter((t) => t.status === "REVIEW").length;
  const pausedAgents = agents.filter((a) => a.status === "paused");
  const ownerAgent = mission ? agents.find((a) => a.assignedTaskIds.includes(mission.id)) : undefined;
  const ownerIdentity = agentIdentity(ownerAgent?.role, ownerAgent?.icon);
  const lastEvent = activity[0];

  const strip: { label: string; value: string; section: string }[] = [
    { label: "Progress", value: s.progress == null ? "—" : `${s.progress}%`, section: "tasks" },
    { label: "Open tasks", value: String(s.tasksOpen), section: "tasks" },
    { label: "Agents", value: `${s.agentsActive}/${s.agentsTotal}`, section: "agents" },
    { label: "Knowledge", value: String(s.knowledgeCount), section: "knowledge" },
    { label: "Memories", value: String(s.memoryActive), section: "memory" },
    { label: "Last activity", value: lastEvent ? timeAgo(lastEvent.at) : "—", section: "activity" },
  ];

  const attention: { Icon: LucideIcon; tone: string; text: string; section: string }[] = [];
  if (overdue.length)
    attention.push({
      Icon: AlertTriangle,
      tone: "text-destructive",
      text: `${overdue.length} overdue task${overdue.length > 1 ? "s" : ""} on the board`,
      section: "tasks",
    });
  if (reviewCount)
    attention.push({
      Icon: Clock,
      tone: "text-warning",
      text: `${reviewCount} task${reviewCount > 1 ? "s" : ""} awaiting review`,
      section: "tasks",
    });
  if (s.memoryNeedsReview)
    attention.push({
      Icon: BrainCircuit,
      tone: "text-warning",
      text: s.memoryNeedsReview > 1 ? `${s.memoryNeedsReview} memories need confirmations` : "1 memory needs confirmation",
      section: "memory",
    });
  if (pausedAgents.length)
    attention.push({
      Icon: Bot,
      tone: "text-muted-foreground",
      text: `${pausedAgents.length} assigned agent${pausedAgents.length > 1 ? "s" : ""} paused`,
      section: "agents",
    });

  const roster = [...agents]
    .map((a) => ({ a, at: agentLastSeen(a) }))
    .sort((x, y) => (y.at ? Date.parse(y.at) : 0) - (x.at ? Date.parse(x.at) : 0))
    .slice(0, 3);

  const quickActions = [
    { Icon: MessageSquare, label: "Open Workspace", section: "workspace" },
    { Icon: CheckSquare, label: "Task board", section: "tasks" },
    { Icon: Hammer, label: "Continue in Forge", section: "forge" },
    { Icon: BookOpenText, label: "Knowledge base", section: "knowledge" },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Command header line — stage and recency, both derived from the board. */}
      <p className="text-[11px] text-muted-foreground">
        <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/70">
          {s.stage}
        </span>
        <span className="mx-1.5">·</span>
        last change {timeAgo(s.lastTouchedAt ?? "")}
      </p>

      {/* Command strip — typography metrics, each cell jumps to its owning surface. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border/60 sm:grid-cols-3 lg:grid-cols-6">
        {strip.map((cell) => (
          <StripCell key={cell.label} label={cell.label} value={cell.value} onClick={() => go(cell.section)} />
        ))}
      </div>

      {/* Current mission — the focal point of the command center. */}
      <section className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.07] via-card to-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-primary">
            <Target className="h-3 w-3" /> Current mission
          </p>
          {mission && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-card/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span className={`h-1.5 w-1.5 rounded-full ${TASK_STATUS_DOT[mission.status] ?? "bg-muted-foreground"}`} />
              {STATUS_LABEL[mission.status] ?? mission.status}
              {mission.dueDate && (
                <span className={overdue.includes(mission) ? "text-destructive" : undefined}>
                  · due {mission.dueDate.slice(5)}
                </span>
              )}
            </span>
          )}
        </div>

        {mission ? (
          <div className="mt-2.5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_212px] sm:items-start">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight">{mission.title}</h2>
              <div className="mt-3 max-w-sm">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    {s.tasksDone} of {s.tasksTotal} tasks done
                  </span>
                  <span className="font-mono tabular-nums">{s.progress == null ? "—" : `${s.progress}%`}</span>
                </div>
                <Progress value={s.progress ?? 0} className="mt-1.5 h-1.5" />
              </div>
              <p className="mt-3 min-w-0 truncate text-[12px]">
                <span className="text-muted-foreground">Next: </span>
                {next ? (
                  <button onClick={() => go("tasks")} className="text-foreground/90 transition-colors hover:text-primary hover:underline">
                    {next.title}
                  </button>
                ) : (
                  <span className="text-muted-foreground">nothing queued — add work on the board</span>
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => go("workspace")}>
                  <MessageSquare className="h-3 w-3" /> Open Workspace
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => go("tasks")}>
                  <CheckSquare className="h-3 w-3" /> Task board
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => go("forge")}>
                  <Hammer className="h-3 w-3" /> Open Forge
                </Button>
              </div>
            </div>

            {/* Owner column — role identity from the shared map; status stays its own mark. */}
            <div className="rounded-xl border border-border/70 bg-card/70 p-3">
              <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Owner</p>
              {ownerAgent ? (
                <>
                  <div className="mt-2 flex items-start gap-2.5">
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${ownerIdentity.tile}`}
                      aria-hidden="true"
                    >
                      <ownerIdentity.Icon className="h-4 w-4" />
                    </span>
                    <p className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{ownerAgent.name}</span>
                      <span className={`block truncate text-[11px] ${ownerIdentity.accent}`}>{ownerAgent.role}</span>
                    </p>
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                    <span className={`h-1.5 w-1.5 rounded-full ${AGENT_DOT[ownerAgent.status] ?? "bg-muted-foreground"}`} />
                    {ownerAgent.status}
                  </p>
                </>
              ) : mission.assigneeId ? (
                <p className="mt-2 font-mono text-[11px] text-muted-foreground">{mission.assigneeId}</p>
              ) : (
                <p className="mt-2 text-[11px] text-muted-foreground">unassigned — set one on the board</p>
              )}
            </div>
          </div>
        ) : (
          <>
            <h2 className="mt-2.5 text-lg font-semibold tracking-tight">
              {s.tasksTotal ? "The board is clear" : "No work on the board yet"}
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {s.tasksTotal
                ? `All ${s.tasksTotal} tasks in this project are done.`
                : "Add tasks in the board and this panel becomes the project's live mission."}
            </p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => go("tasks")}>
                <CheckSquare className="h-3 w-3" /> Open task board
              </Button>
            </div>
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          {/* Needs your attention — every item links to the surface that resolves it. */}
          <Panel eyebrow="Needs your attention" icon={AlertTriangle}>
            {attention.length ? (
              <ul className="divide-y divide-border/60">
                {attention.map((item) => (
                  <li key={item.text}>
                    <button
                      onClick={() => go(item.section)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-accent/40"
                    >
                      <item.Icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} />
                      <span className="min-w-0 flex-1 truncate text-[12px]">{item.text}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/60" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center justify-center gap-2 px-4 py-5 text-center text-[11.5px] text-muted-foreground">
                <CircleCheck className="h-3.5 w-3.5 text-success" />
                Nothing needs you — the board is on track.
              </p>
            )}
          </Panel>

          {/* Recent activity — derived feed, newest first. */}
          <Panel eyebrow="Recent activity" icon={Sparkles} action={<ViewAll label="View all" onClick={() => go("activity")} />}>
            {activity.length === 0 ? (
              <PanelEmpty text="Nothing has happened in this project yet." />
            ) : (
              <ul className="divide-y divide-border/60">
                {activity.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex min-w-0 items-center gap-3 px-4 py-2.5">
                    <p className="min-w-0 flex-1 truncate text-[12px]">
                      {a.origin === "agent" ? (
                        <>
                          <span className="font-medium">{a.agent}</span>
                          <span className="text-muted-foreground"> {a.text}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">{a.text} </span>
                          <span className="font-medium">{a.target}</span>
                        </>
                      )}
                      {a.domain !== "agent" && (
                        <span className="ml-1.5 font-mono text-[9px] uppercase text-muted-foreground/60">{a.domain}</span>
                      )}
                    </p>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          {/* Agent activity — compact view of the roster; the Agent Center owns the detail. */}
          <Panel
            eyebrow="Agent activity"
            icon={Bot}
            action={<ViewAll label="All agents" onClick={() => go("agents")} />}
          >
            {roster.length === 0 ? (
              <PanelEmpty text="No agents work on this project yet." />
            ) : (
              <ul className="divide-y divide-border/60">
                {roster.map(({ a, at }) => {
                  const entry = a.activity.length
                    ? [...a.activity].sort((x, y) => y.at.localeCompare(x.at))[0]
                    : undefined;
                  const identity = agentIdentity(a.role, a.icon);
                  return (
                    <li key={a.name} className="flex items-start gap-2.5 px-4 py-2.5">
                      <span className={`relative mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${identity.tile}`} aria-hidden="true">
                        <identity.Icon className="h-3.5 w-3.5" />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-card ${AGENT_DOT[a.status] ?? "bg-muted-foreground"}`}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[12px] font-medium">{a.name}</span>
                          <span className={`shrink-0 font-mono text-[9px] uppercase tracking-wider ${identity.accent}`}>{a.role}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {entry ? `${entry.text} · ${timeAgo(entry.at)}` : at ? `Last seen ${timeAgo(at)}` : "Hasn't run yet"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* Knowledge base — titles from the store; the Knowledge Center owns the content. */}
          <Panel
            eyebrow="Knowledge"
            icon={BookOpenText}
            action={<ViewAll label="View all" onClick={() => go("knowledge")} />}
          >
            {knowledge.length === 0 ? (
              <PanelEmpty text="Nothing stored yet — add sources in Knowledge." />
            ) : (
              <ul className="divide-y divide-border/60">
                {knowledge.slice(0, 3).map((k) => (
                  <li key={k.id} className="flex min-w-0 items-center gap-2 px-4 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-[12px]">{k.title}</span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{timeAgo(k.updatedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-border/60 px-4 py-2 font-mono text-[10px] text-muted-foreground">
              {s.knowledgeCount} in the base
            </p>
          </Panel>

          {/* Memory — lifecycle counts and the newest remembered items. */}
          <Panel
            eyebrow="Memory"
            icon={BrainCircuit}
            action={<ViewAll label="View all" onClick={() => go("memory")} />}
          >
            {memory.length === 0 ? (
              <PanelEmpty text="ArVO hasn't formed memories for this project yet." />
            ) : (
              <ul className="divide-y divide-border/60">
                {memory.slice(0, 2).map((m) => (
                  <li key={m.id} className="flex min-w-0 items-center gap-2 px-4 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-[12px]">{m.title}</span>
                    <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-muted-foreground/70">{m.type}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-border/60 px-4 py-2 font-mono text-[10px] text-muted-foreground">
              {s.memoryActive} active{s.memoryNeedsReview > 0 && <span className="text-warning"> · {s.memoryNeedsReview} to confirm</span>}
            </p>
          </Panel>

          {/* Quick actions — every one is a real route in this project. */}
          <Panel eyebrow="Quick actions">
            <ul className="divide-y divide-border/60">
              {quickActions.map((qa) => (
                <li key={qa.label}>
                  <button
                    onClick={() => go(qa.section)}
                    className="group flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-accent/40"
                  >
                    <qa.Icon className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-primary" />
                    <span className="flex-1 text-[12px]">{qa.label}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
