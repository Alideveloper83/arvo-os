import { useMemo } from "react";
import { toggleDone } from "@/domains/tasks/state/task-store";
import { useProjects } from "@/domains/projects/hooks/useProjects";
import { needsReview } from "@/domains/memory/state/memory-store";
import type { Task, TaskPriority, TaskStatus } from "@/domains/tasks/types/task.types";
import {
  useAgentsStore,
  useKnowledgeStore,
  useMemoryStore,
  useTasksStore,
} from "./store-access";
import type { ActivityItem } from "./activity.read-model";
import { useSystemActivity } from "./activity.read-model";

/**
 * Home composition read model.
 *
 * The Home dashboard is a view over the other domains, never an owner of
 * data. Everything the screen shows — focus list, agent feed, greeting
 * insights — is derived here from the persisted Task, Agents, Knowledge and
 * Memory stores. If a store changes, Home reflects it on the next render.
 */
const PRIORITY_WEIGHT: Record<TaskPriority, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const FOCUS_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "REVIEW"];

export interface HomeFocusTask {
  id: string;
  title: string;
  projectId: string;
  projectName?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
}

export interface HomeWorkload {
  openTasks: number;
  inProgress: number;
  inReview: number;
  tasksDone: number;
  activeAgents: number;
  idleAgents: number;
  agentsTotal: number;
  memoriesNeedsReview: number;
  knowledgeAddedThisWeek: number;
  projectsActive: number;
}

export interface HomeComposition {
  workload: HomeWorkload;
  focusTasks: HomeFocusTask[];
  agentEvents: ActivityItem[];
  activity: ActivityItem[];
  /** Marks the real task DONE in the board store — Home never keeps a shadow copy. */
  completeFocusTask: (id: string) => void;
}

export function useHomeComposition(): HomeComposition {
  const [tasks, setTasks] = useTasksStore();
  const [knowledge] = useKnowledgeStore();
  const [memory] = useMemoryStore();
  const [agents] = useAgentsStore();
  const projects = useProjects();
  const activity = useSystemActivity();

  return useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const focus = tasks
      .filter((t) => FOCUS_STATUSES.includes(t.status))
      .sort((a, b) => {
        const p = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        if (p !== 0) return p;
        return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
      })
      .slice(0, 5)
      .map((t) => ({
        id: t.id,
        title: t.title,
        projectId: t.projectId,
        projectName: projects.find((p) => p.id === t.projectId)?.name,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
      }));

    const workload: HomeWorkload = {
      openTasks: tasks.filter((t) => t.status !== "DONE").length,
      inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
      inReview: tasks.filter((t) => t.status === "REVIEW").length,
      tasksDone: tasks.filter((t) => t.status === "DONE").length,
      activeAgents: agents.filter((a) => a.status === "active").length,
      idleAgents: agents.filter((a) => a.status === "idle").length,
      agentsTotal: agents.length,
      memoriesNeedsReview: memory.filter(needsReview).length,
      knowledgeAddedThisWeek: knowledge.filter((k) => Date.parse(k.createdAt) >= weekAgo).length,
      projectsActive: projects.filter((p) => !p.archived && p.status === "active").length,
    };

    const agentEvents = activity.filter((e) => e.origin === "agent").slice(0, 5);

    return {
      workload,
      focusTasks: focus,
      agentEvents,
      activity,
      completeFocusTask: (id: string) => setTasks((prev) => toggleDone(prev, id)),
    };
  }, [tasks, knowledge, memory, agents, projects, activity, setTasks]);
}
