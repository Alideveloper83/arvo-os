import { agentIdentity } from "@/app/read-models/agent-identity";
import type { Agent } from "../types/agent.types";
import { statusMeta } from "../utils/format";

/**
 * Specialist identity tile: the role glyph inside a tinted square with the
 * status mark in its corner. Active agents carry a slow pulse — the one place
 * the roster is allowed to look alive. Colour and glyph come from the single
 * identity map; the corner dot alone carries status.
 */
export function IdentityBlock({ agent, size = "sm" }: { agent: Agent; size?: "sm" | "lg" }) {
  const { Icon, tile, accent } = agentIdentity(agent.role, agent.icon);
  const status = statusMeta[agent.status];
  const box = size === "lg" ? "h-11 w-11 rounded-lg" : "h-9 w-9 rounded-md";
  const glyph = size === "lg" ? "h-[18px] w-[18px]" : "h-4 w-4";
  const dot = size === "lg" ? "h-2.5 w-2.5 -bottom-1 -right-1" : "h-2 w-2 -bottom-0.5 -right-0.5";
  return (
    <span className={`relative grid shrink-0 place-items-center border border-border ${box} ${tile}`} aria-hidden="true">
      <Icon className={`${glyph} ${accent}`} />
      <span className={`absolute rounded-full ring-2 ring-background ${dot} ${status.dot}`}>
        {status.live && <span className={`block h-full w-full animate-pulse rounded-full ${status.dot} motion-reduce:animate-none`} />}
      </span>
    </span>
  );
}

/** Status as dot + word — never color alone. */
export function StatusChip({ status, className = "" }: { status: Agent["status"]; className?: string }) {
  const meta = statusMeta[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${meta.text} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function ScopeBadge({ label }: { label: string }) {
  return (
    <span className="shrink-0 rounded border border-border/70 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
  );
}

export function CapabilityChip({ label }: { label: string }) {
  return (
    <span className="shrink-0 rounded bg-accent/50 px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
  );
}
