import { Info, BadgeCheck, Gavel, Lightbulb, SlidersHorizontal, type LucideIcon } from "lucide-react";
import type {
  MemoryConfidence,
  MemoryImportance,
  MemorySource,
  MemoryStatus,
  MemoryType,
} from "../types/memory.types";

export const typeMeta: Record<MemoryType, {
  label: string;
  plural: string;
  hint: string;
  Icon: LucideIcon;
  /** Restrained semantic accent — applied to small labels, dots and rails only. */
  accent: string;
  dot: string;
}> = {
  FACT: { label: "Fact", plural: "Facts", hint: "Stable information about the project", Icon: BadgeCheck, accent: "text-secondary-foreground/80", dot: "bg-muted-foreground/50" },
  PREFERENCE: { label: "Preference", plural: "Preferences", hint: "How you want the project handled", Icon: SlidersHorizontal, accent: "text-success/90", dot: "bg-success/70" },
  DECISION: { label: "Decision", plural: "Decisions", hint: "A choice that has already been made", Icon: Gavel, accent: "text-primary/90", dot: "bg-primary/80" },
  CONTEXT: { label: "Context", plural: "Context", hint: "Background worth understanding", Icon: Info, accent: "text-muted-foreground", dot: "bg-muted-foreground/40" },
  LESSON: { label: "Lesson", plural: "Lessons", hint: "Something learned from previous work", Icon: Lightbulb, accent: "text-warning/90", dot: "bg-warning/70" },
};

/** Dot is the only importance indicator in lists — the word always accompanies it. */
export const importanceMeta: Record<MemoryImportance, { label: string; dot: string }> = {
  HIGH: { label: "High", dot: "bg-primary" },
  MEDIUM: { label: "Medium", dot: "bg-foreground/35" },
  LOW: { label: "Low", dot: "bg-muted-foreground/35" },
};

/**
 * Source display is worded so future agent memories read naturally without a
 * UI change: USER is yours, AGENT/SYSTEM are ArVO's own recollection.
 */
export const sourceLabel: Record<MemorySource, string> = {
  USER: "Added by you",
  AGENT: "Remembered by ArVO",
  SYSTEM: "System memory",
};

/** Lifecycle labels stay quiet — status is a word, not a badge. */
export const statusMeta: Record<MemoryStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "text-muted-foreground" },
  NEEDS_REVIEW: { label: "Needs review", className: "text-primary/80" },
  ARCHIVED: { label: "Archived", className: "text-muted-foreground/60" },
};

/** Confidence is a muted word; no badges (spec §7). */
export const confidenceMeta: Record<MemoryConfidence, { label: string }> = {
  HIGH: { label: "High confidence" },
  MEDIUM: { label: "Medium confidence" },
  LOW: { label: "Low confidence" },
};

/**
 * Deterministic "why it matters" copy, keyed only by memory type — no AI
 * reasoning is implied or fabricated.
 */
export const whyItMatters: Record<MemoryType, string> = {
  FACT: "Facts like this are treated as ground truth when planning related work.",
  PREFERENCE: "Preferences like this steer how ArVO should shape the project.",
  DECISION: "Decisions like this constrain future choices that touch the same area.",
  CONTEXT: "This background helps ArVO judge what fits the current phase of the project.",
  LESSON: "Lessons like this help ArVO avoid repeating a known mistake.",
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

/** Day header for the memory timeline. */
export function dayLabel(iso: string, now: number = Date.now()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const midnight = (t: number) => {
    const x = new Date(t);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
  };
  const days = Math.round((midnight(now) - midnight(d.getTime())) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** `HH:MM` for a timeline row. */
export function timeOfDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim().replace(/^#/, "").toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
}

/** Local `YYYY-MM-DD` for review dates (stored as plain dates, not instants). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fromISODate(s: string): Date | null {
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `Oct 5, 2026` for detail rows. */
export function dateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Whole days before `now` for "Last confirmed 43 days ago". */
export function daysSince(iso: string, now: number = Date.now()): number {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((now - then) / DAY));
}
