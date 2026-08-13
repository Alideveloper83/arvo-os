import { Brain, BookOpen, Palette, Layers, ServerCog, Database, Bug, Cloud, FileText } from "lucide-react";
import type { Agent, AgentStatus } from "../types/agent.types";

export const agentTone: Record<AgentStatus, string> = {
  thinking: "text-violet-400 border-violet-400/30 bg-violet-400/10",
  working: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  waiting: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  blocked: "text-red-400 border-red-400/30 bg-red-400/10",
  completed: "text-sky-400 border-sky-400/30 bg-sky-400/10",
  idle: "text-muted-foreground border-border bg-muted/40",
};

export const agents: Agent[] = [
  { name: "Product Manager", role: "PM", icon: Brain, status: "completed", objective: "Ship v1 GPA calculator", task: "Approved MVP scope", progress: 100 },
  { name: "Research Agent", role: "RSCH", icon: BookOpen, status: "completed", objective: "Benchmark NG universities", task: "Mapped 6 grading scales", progress: 100 },
  { name: "UI/UX Designer", role: "UX", icon: Palette, status: "working", objective: "Design system + flows", task: "Semester selector variants", progress: 64 },
  { name: "Frontend Engineer", role: "FE", icon: Layers, status: "waiting", objective: "Implement React shell", task: "Waiting on design lock", progress: 0 },
  { name: "Backend Engineer", role: "BE", icon: ServerCog, status: "thinking", objective: "API contract", task: "Drafting tRPC router", progress: 22 },
  { name: "Database Engineer", role: "DB", icon: Database, status: "completed", objective: "Schema for grades", task: "Migrations generated", progress: 100 },
  { name: "QA Engineer", role: "QA", icon: Bug, status: "idle", objective: "Coverage plan", task: "—", progress: 0 },
  { name: "DevOps", role: "OPS", icon: Cloud, status: "idle", objective: "CI/CD + preview", task: "—", progress: 0 },
  { name: "Docs Agent", role: "DOC", icon: FileText, status: "waiting", objective: "README + user guide", task: "Waiting for feature freeze", progress: 12 },
];
