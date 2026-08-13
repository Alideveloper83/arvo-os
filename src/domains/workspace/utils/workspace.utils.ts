/** Mock AI response generator — pure, deterministic, easy to swap for a real API. */
import { BASE_AGENTS } from "../data/workspace.mock";
import type { AiMode, Agent, AgentStatus } from "../types/workspace.types";
export function mockAIReply(prompt: string): string {
  const p = prompt.toLowerCase();
  if (p.includes("prd")) return "Drafting a PRD now. I'll cover problem, users, goals, non-goals, and milestones — let me know if you want a specific template.";
  if (p.includes("roadmap")) return "Here's a 6-week roadmap split into discovery, build, and launch phases. I can expand any phase into tasks.";
  if (p.includes("research")) return "I'll pull the top 5 sources and synthesize. Want citations inline or as footnotes?";
  if (p.includes("design") || p.includes("ui")) return "I can spec the screens, components, and interaction states. Should I start with a flow diagram?";
  return "Got it. Here's how I'd approach this:\n\n1. Clarify the goal and constraints\n2. Break it into 3–5 milestones\n3. Identify the first concrete action\n\nWant me to expand any of these?";
}

export function agentsForMode(mode: AiMode, streaming: boolean): Agent[] {
  if (!streaming) return BASE_AGENTS;
  const map: Record<AiMode, Partial<Record<string, { status: AgentStatus; task: string }>>> = {
    build:      { pm: { status: "done",    task: "Requirements captured" },
                  ui: { status: "working", task: "Generating interface…" },
                  fe: { status: "queued",  task: "Waiting on design" } },
    research:   { rs: { status: "working", task: "Searching documentation…" },
                  pm: { status: "thinking",task: "Framing questions" } },
    plan:       { pm: { status: "working", task: "Structuring roadmap…" } },
    design:     { ui: { status: "working", task: "Composing layout…" } },
    debug:      { qa: { status: "working", task: "Isolating failure…" },
                  fe: { status: "thinking",task: "Reviewing trace" } },
    review:     { qa: { status: "working", task: "Auditing output…" } },
    deploy:     { be: { status: "working", task: "Provisioning runtime…" },
                  qa: { status: "queued",  task: "Preflight checks" } },
    brainstorm: { pm: { status: "thinking",task: "Expanding ideas…" } },
  };
  const overlay = map[mode] ?? {};
  return BASE_AGENTS.map((a) => (overlay[a.id] ? { ...a, ...overlay[a.id]! } : a));
}

export function suggestNextAction(mode: AiMode): { label: string; reason: string } {
  switch (mode) {
    case "build":      return { label: "Continue Dashboard Design",   reason: "Frontend engineer is generating components." };
    case "research":   return { label: "Synthesize research findings", reason: "12 sources ready for review." };
    case "plan":       return { label: "Turn milestones into tasks",   reason: "Roadmap is drafted, tasks are missing." };
    case "design":     return { label: "Review UI Components",         reason: "Design brief completed 20 min ago." };
    case "debug":      return { label: "Reproduce failing test",       reason: "QA isolated the failure path." };
    case "review":     return { label: "Approve PRD v0.1",             reason: "Reviewer completed audit pass." };
    case "deploy":     return { label: "Deploy Preview",               reason: "Preflight checks passed." };
    case "brainstorm": return { label: "Pick a direction to prototype",reason: "8 ideas generated." };
  }
}

export type ResponseBlock =
  | { type: "para"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "code"; text: string };

export function parseBlocks(text: string): ResponseBlock[] {
  const lines = text.split("\n");
  const out: ResponseBlock[] = [];
  let list: string[] | null = null;
  let code: string[] | null = null;
  const flush = () => {
    if (list) { out.push({ type: "list", items: list }); list = null; }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith("```")) {
      if (code) { out.push({ type: "code", text: code.join("\n") }); code = null; }
      else { flush(); code = []; }
      continue;
    }
    if (code) { code.push(raw); continue; }
    if (!line.trim()) { flush(); continue; }
    if (/^#{1,3}\s+/.test(line)) { flush(); out.push({ type: "heading", text: line.replace(/^#+\s+/, "") }); continue; }
    if (/^[-*]\s+/.test(line)) { (list ??= []).push(line.replace(/^[-*]\s+/, "")); continue; }
    if (/^\d+\.\s+/.test(line)) { (list ??= []).push(line.replace(/^\d+\.\s+/, "")); continue; }
    flush();
    out.push({ type: "para", text: line });
  }
  flush();
  if (code) out.push({ type: "code", text: code.join("\n") });
  return out;
}

export function inline(s: string) {
  return s
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-medium text-foreground">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="font-mono text-[12px] rounded bg-muted/60 px-1 py-0.5">$1</code>');
}
