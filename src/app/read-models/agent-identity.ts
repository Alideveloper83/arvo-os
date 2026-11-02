import {
  BarChart3,
  Bot,
  ClipboardList,
  Code2,
  Palette,
  PenLine,
  Rocket,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { AgentIconKey, AgentRole } from "@/domains/agents/types/agent.types";

/**
 * Agent identity — the single role → glyph + colour map.
 *
 * One map, every surface: the Agents directory and detail sheet, Home's agent
 * activity centre, the project Overview roster and the mission owner all read
 * these entries, so a role never gets a second, hardcoded look. Status is
 * deliberately absent — it is carried by `statusMeta` in the Agents domain and
 * stays a separate mark from the role identity.
 *
 * Type-only import of the Agents model keeps this module dependency-free (lucide
 * and types), which is why the domain's own state module may import it without
 * reaching the registry-backed read-model barrel.
 *
 * Colours come from the theme tokens in `src/styles.css`: primary, info,
 * success, warning, plum and destructive are six distinct hues, each defined
 * once for light and once for dark. The role word is always rendered next to
 * the tile, so hue is never the only carrier.
 */
export const AGENT_GLYPH_LIBRARY: { key: AgentIconKey; Icon: LucideIcon; label: string }[] = [
  { key: "clipboard", Icon: ClipboardList, label: "Plan" },
  { key: "code", Icon: Code2, label: "Build" },
  { key: "search", Icon: Search, label: "Research" },
  { key: "palette", Icon: Palette, label: "Design" },
  { key: "pen", Icon: PenLine, label: "Write" },
  { key: "shield", Icon: ShieldCheck, label: "Test" },
  { key: "chart", Icon: BarChart3, label: "Analyze" },
  { key: "rocket", Icon: Rocket, label: "Ship" },
];

const GLYPHS = new Map<string, LucideIcon>(AGENT_GLYPH_LIBRARY.map((g) => [g.key, g.Icon]));

export interface AgentRoleIdentity {
  /** Text colour of the role word. */
  accent: string;
  /** Tinted container for the glyph. */
  tile: string;
  /** Glyph a newly created agent of this role starts with. */
  defaultIcon: AgentIconKey;
}

const AGENT_ROLE_IDENTITIES: Record<string, AgentRoleIdentity> = {
  Management: {
    accent: "text-primary",
    tile: "bg-primary/10 text-primary",
    defaultIcon: "clipboard",
  },
  Development: { accent: "text-info", tile: "bg-info/12 text-info", defaultIcon: "code" },
  Research: { accent: "text-success", tile: "bg-success/12 text-success", defaultIcon: "search" },
  Design: { accent: "text-warning", tile: "bg-warning/15 text-warning", defaultIcon: "palette" },
  Writing: { accent: "text-plum", tile: "bg-plum/12 text-plum", defaultIcon: "pen" },
  QA: {
    accent: "text-destructive",
    tile: "bg-destructive/12 text-destructive",
    defaultIcon: "shield",
  },
};

/** Unknown or unset role: neutral grey and the generic agent mark, never a guess. */
const UNKNOWN_ROLE_IDENTITY: AgentRoleIdentity = {
  accent: "text-muted-foreground",
  tile: "bg-muted text-muted-foreground",
  defaultIcon: "clipboard",
};

export interface AgentIdentityView extends AgentRoleIdentity {
  Icon: LucideIcon;
}

/**
 * Resolve an agent's presentation identity. The role owns the colour and the
 * fallback glyph; the record's own `icon` (seeded from the role, editable in
 * the agent dialog) owns the glyph, so the directory and the feeds agree by
 * construction.
 */
export function agentIdentity(
  role?: AgentRole | string | null,
  icon?: AgentIconKey | string | null,
): AgentIdentityView {
  const identity = (role && AGENT_ROLE_IDENTITIES[role]) || UNKNOWN_ROLE_IDENTITY;
  const glyph = (icon && GLYPHS.get(icon)) || GLYPHS.get(identity.defaultIcon) || Bot;
  return { ...identity, Icon: glyph };
}
