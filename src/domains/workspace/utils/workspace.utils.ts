/** Mock AI response generator — pure, deterministic, easy to swap for a real API. */
import { timeAgo } from "@/shared/utils/time";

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
