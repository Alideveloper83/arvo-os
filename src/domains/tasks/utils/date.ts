const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Local-time `Date` → `YYYY-MM-DD`. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** `YYYY-MM-DD` → local-midnight `Date`, or null when malformed. */
export function fromISODate(iso: string): Date | null {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

/** `YYYY-MM-DD` → `Oct 12`. Pure string math, so SSR and client markup agree. */
export function formatDue(iso: string): string {
  const [, month, day] = iso.split("-");
  const m = Number(month);
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${Number(day)}` : iso;
}

/** `YYYY-MM-DD` → `Oct 12, 2026`. */
export function formatDueLong(iso: string): string {
  const [year, month, day] = iso.split("-");
  const m = Number(month);
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${Number(day)}, ${year}` : iso;
}

export interface DueDisplay {
  label: string;
  overdue: boolean;
}

/** Card label: `Today` / `Tomorrow` / `Oct 12` / `Overdue · Oct 8`. */
export function dueDisplay(iso: string, todayIso: string = toISODate(new Date())): DueDisplay {
  if (iso === todayIso) return { label: "Today", overdue: false };
  const t = fromISODate(todayIso);
  const tomorrowIso = t ? toISODate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) : "";
  if (iso === tomorrowIso) return { label: "Tomorrow", overdue: false };
  const short = formatDue(iso);
  return iso < todayIso ? { label: `Overdue · ${short}`, overdue: true } : { label: short, overdue: false };
}
