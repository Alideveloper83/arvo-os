/**
 * Context-Aware Project Routing — the deterministic name matcher behind the Home
 * composer's suggestion.
 *
 * Projects owns project identity, so it owns the one question that depends on it:
 * *which project, if any, does this prompt name?* Everything else about routing is
 * Home's decision (whether to suggest at all) and the user's decision (whether to
 * accept it). The function never assigns a conversation to a project; it returns a
 * candidate id, and the composer labels it as a suggestion the user may override.
 *
 * V1 is deliberately conservative and explains itself: a suggestion needs a
 * distinctive token from exactly one active project's *name* (descriptions and
 * categories are never consulted) and one of the nine approved work-intent verbs
 * in the same sentence, and it is vetoed by the comparison phrasings that mean
 * "talk about" rather than "work on". Anything uncertain returns undefined, which
 * the composer shows as Unassigned. No model, no classifier, no guess from
 * recently opened projects.
 *
 * Kept pure and browser-free (type-only imports, no `@/` alias) so
 * `scratch-qa/unit-project-intent.mjs` can assert every rule through Node.
 */

/** The only fields matching reads: an id, a name, and whether the project is archived. */
export type IntentProject = { id: string; name: string; archived?: boolean };

/**
 * Words that appear in plenty of project names without identifying any of them.
 * A prompt that only says "platform" is not addressed to a project, so these
 * never match — and a token shared by two live names is dropped by `distinctive`
 * for the same reason.
 */
const GENERIC_TOKENS = new Set([
  "a",
  "an",
  "ai",
  "and",
  "app",
  "application",
  "applications",
  "apps",
  "at",
  "by",
  "center",
  "cloud",
  "data",
  "demo",
  "feature",
  "features",
  "for",
  "from",
  "hub",
  "in",
  "is",
  "its",
  "member",
  "members",
  "new",
  "of",
  "on",
  "or",
  "os",
  "our",
  "platform",
  "platforms",
  "product",
  "products",
  "project",
  "projects",
  "service",
  "services",
  "site",
  "sites",
  "system",
  "systems",
  "team",
  "teams",
  "that",
  "the",
  "these",
  "those",
  "this",
  "to",
  "tool",
  "tools",
  "web",
  "with",
  "without",
  "workspace",
  "workspaces",
  "your",
]);

/**
 * The approved V1 work-intent vocabulary — nine verbs, their regular inflections,
 * and nothing else. An open-ended "does this sound like work?" judgement is
 * exactly the unrestricted classifier the requirement rules out.
 */
const WORK_INTENT = [
  /\bimprov(?:e|es|ed|ing)\b/,
  /\bfix(?:es?|ed|ing)?\b/,
  /\bbuild(?:s|ing)?\b/,
  /\bbuilt\b/,
  /\badd(?:s|ed|ing)?\b/,
  /\brefactor(?:s|ed|ing)?\b/,
  /\bdebug(?:s|ged|ging)?\b/,
  /\breview(?:s|ed|ing)?\b/,
  /\bship(?:s|ped|ping)?\b/,
  /\bclean(?:s|ed|ing)?[\s-]up\b/,
];

/**
 * Phrasings that mean "talk about projects" instead of "work on one", so they veto
 * a suggestion rather than feed one. "Compare … with" is checked as a pair.
 */
const BLOCKED = [/\bversus\b/, /\bvs\b/, /\bhow other\b/, /\blike the\b/, /\bexamples? of\b/];

/** Lowercase, then drop possessives so "ArVO's" and "Arvo’s" both reduce to "arvo". */
export function normalizeIntentText(text: string): string {
  return (text ?? "")
    .toLowerCase()
    .replace(/['’]s(?![a-z])/g, "")
    .replace(/['’`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sentence boundaries. Intent has to be connected to the project reference, and
 * a sentence is the cheapest honest unit for "connected" — "Improve the login
 * flow. What is Arvo?" names a project without asking for work on it.
 */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function hasWorkIntent(sentence: string): boolean {
  return WORK_INTENT.some((rx) => rx.test(sentence));
}

function isComparison(sentence: string): boolean {
  if (/\bcompare\b/.test(sentence) && /\bwith\b/.test(sentence)) return true;
  return BLOCKED.some((rx) => rx.test(sentence));
}

/** Whole-word test against already-normalized sentence text. */
function mentions(sentence: string, token: string): boolean {
  return new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(sentence);
}

/**
 * Each distinctive name token mapped to the projects it identifies. A token in a
 * generic word list identifies nothing; a token shared by two live names is
 * ambiguous by construction, so it is dropped rather than resolved by priority —
 * two projects called "… Platform" must not turn every "platform" prompt into a
 * guess.
 */
function distinctive(projects: IntentProject[]): Map<string, Set<string>> {
  const owners = new Map<string, Set<string>>();
  for (const project of projects) {
    for (const token of normalizeIntentText(project.name)
      .split(/[^a-z0-9]+/)
      .filter(Boolean)) {
      if (GENERIC_TOKENS.has(token)) continue;
      const set = owners.get(token) ?? new Set<string>();
      set.add(project.id);
      owners.set(token, set);
    }
  }
  for (const [token, ids] of [...owners]) if (ids.size > 1) owners.delete(token);
  return owners;
}

/**
 * The single project this prompt clearly asks for work on, or undefined. Archived
 * projects are filtered out before matching, so they can be neither suggested nor
 * make a live project ambiguous — their chats keep their stored association,
 * which is a separate concern from who may be *newly* assigned.
 */
export function suggestProject(
  prompt: string,
  projects: readonly IntentProject[],
): string | undefined {
  const text = normalizeIntentText(prompt);
  if (!text) return undefined;
  const candidates = (projects ?? []).filter((p) => p && p.id && !p.archived);
  if (!candidates.length) return undefined;
  const tokens = distinctive(candidates);
  if (!tokens.size) return undefined;

  const qualified = new Set<string>();
  for (const sentence of sentences(text)) {
    if (!hasWorkIntent(sentence) || isComparison(sentence)) continue;
    const hits = new Set<string>();
    for (const [token, ids] of tokens) {
      if (!mentions(sentence, token)) continue;
      for (const id of ids) hits.add(id);
    }
    // One sentence naming two projects qualifies neither of them.
    if (hits.size === 1) for (const id of hits) qualified.add(id);
  }
  return qualified.size === 1 ? [...qualified][0] : undefined;
}
