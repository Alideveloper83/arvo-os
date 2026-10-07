import { FileText, Gavel, Link2, NotebookText, Search, type LucideIcon } from "lucide-react";
import type { KnowledgeType } from "../types/knowledge.types";

export const typeMeta: Record<KnowledgeType, {
  label: string;
  plural: string;
  Icon: LucideIcon;
  /** Restrained semantic accent — applied to small labels, dots and rails only. */
  accent: string;
  dot: string;
}> = {
  NOTE: { label: "Note", plural: "Notes", Icon: NotebookText, accent: "text-muted-foreground", dot: "bg-muted-foreground/40" },
  DOCUMENT: { label: "Document", plural: "Documents", Icon: FileText, accent: "text-secondary-foreground/80", dot: "bg-muted-foreground/50" },
  LINK: { label: "Link", plural: "Links", Icon: Link2, accent: "text-warning/90", dot: "bg-warning/70" },
  RESEARCH: { label: "Research", plural: "Research", Icon: Search, accent: "text-success/90", dot: "bg-success/70" },
  DECISION: { label: "Decision", plural: "Decisions", Icon: Gavel, accent: "text-primary/90", dot: "bg-primary/80" },
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Compact relative label for "Updated …" lines; falls back to an absolute date. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "—";
  const delta = Math.max(0, now - then);
  if (delta < MINUTE) return "just now";
  if (delta < HOUR) return `${Math.floor(delta / MINUTE)}m ago`;
  if (delta < DAY) return `${Math.floor(delta / HOUR)}h ago`;
  if (delta < 7 * DAY) return `${Math.floor(delta / DAY)}d ago`;
  const d = new Date(then);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Full timestamp for the detail drawer. */
export function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${hh}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim().replace(/^#/, "").toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
}
