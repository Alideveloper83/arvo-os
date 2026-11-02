/** Mock AI response generator — pure, deterministic, easy to swap for a real API. */
import { timeAgo } from "@/shared/utils/time";
import type { ConvBucket } from "../types/workspace.types";

const DAY = 24 * 60 * 60 * 1000;

/** Recency bucket for an ISO `updatedAt`; used whenever live data is written. */
export function bucketForUpdate(iso: string): ConvBucket {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "today";
  const delta = Date.now() - then;
  if (delta < DAY) return "today";
  if (delta < 2 * DAY) return "yesterday";
  if (delta < 7 * DAY) return "week";
  return "older";
}

/** Live ISO timestamps render as relative labels; legacy seed strings ("2m ago") stay verbatim. */
export function formatConversationTime(value: string): string {
  if (!value.includes("T") || Number.isNaN(Date.parse(value))) return value;
  return timeAgo(value);
}

export function mockAIReply(prompt: string): string {
  const p = prompt.toLowerCase();
  if (p.includes("prd")) return "Drafting a PRD now. I'll cover problem, users, goals, non-goals, and milestones — let me know if you want a specific template.";
  if (p.includes("roadmap")) return "Here's a 6-week roadmap split into discovery, build, and launch phases. I can expand any phase into tasks.";
  if (p.includes("research")) return "I'll pull the top 5 sources and synthesize. Want citations inline or as footnotes?";
  if (p.includes("design") || p.includes("ui")) return "I can spec the screens, components, and interaction states. Should I start with a flow diagram?";
  return "Got it. Here's how I'd approach this:\n\n1. Clarify the goal and constraints\n2. Break it into 3–5 milestones\n3. Identify the first concrete action\n\nWant me to expand any of these?";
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
