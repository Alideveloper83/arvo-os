import type { Conversation, ConvBucket } from "../types/workspace.types";

/**
 * The one conversation query layer: title derivation, ranking, recency bucketing
 * and text matching. The rail, global search and the command palette all read
 * through these functions, so a chat that is findable in one surface is
 * findable in all three, and the ordering a user sees never depends on which
 * screen drew it.
 *
 * Deliberately pure and browser-free (type-only imports, no storage, no DOM) —
 * `scratch-qa/unit-conversation-query.mjs` imports this file directly through
 * Node's TypeScript stripping, which is how the ranking and search rules get
 * proven without adding a test runner.
 */

const MAX_TITLE = 48;
const FALLBACK_TITLE = "New conversation";
const DAY = 24 * 60 * 60 * 1000;

/**
 * The reserved selection token for a chat that does not exist yet. No conversation
 * can hold it — ids come from `crypto.randomUUID()` — so `#new` in the address is
 * unambiguously "show me the draft", and every surface that wants a new chat has
 * one route there instead of a write-first action of its own.
 */
export const DRAFT_CHAT_ID = "new";

/** Parse helper for legacy seed strings ("2m ago"): an unparseable stamp is 0. */
function stamp(iso: string | undefined): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
}

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Title for a chat created from its first message: whitespace collapsed, capped
 * at 48 characters with an ellipsis. Manual rename stays authoritative — this
 * runs once, at creation, and never re-derives an existing title.
 */
export function deriveTitle(text: string): string {
  const collapsed = (text ?? "").replace(/\s+/g, " ").trim();
  if (!collapsed) return FALLBACK_TITLE;
  if (collapsed.length <= MAX_TITLE) return collapsed;
  return `${collapsed.slice(0, MAX_TITLE - 1).trimEnd()}…`;
}

/** Pinned chats first, then most recently updated; source order breaks ties. */
export function rankConversations(list: Conversation[]): Conversation[] {
  return list
    .map((conversation, index) => ({ conversation, index }))
    .sort((a, b) => {
      if (a.conversation.pinned !== b.conversation.pinned) return a.conversation.pinned ? -1 : 1;
      const delta = stamp(b.conversation.updatedAt) - stamp(a.conversation.updatedAt);
      return delta !== 0 ? delta : a.index - b.index;
    })
    .map((ranked) => ranked.conversation);
}

/**
 * Calendar recency bucket, computed at read time: a stored bucket would go stale
 * the moment the day rolls over, so nothing persists one and everything derives
 * it from `updatedAt`. "This Week" is the last seven calendar days rather than
 * the current week, because a chat from Saturday still reads as recent on
 * Tuesday, which is what a conversation list is for.
 */
export function bucketOf(iso: string | undefined, now = Date.now()): ConvBucket {
  const at = stamp(iso);
  if (!at) return "older";
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days <= 7) return "week";
  return "older";
}

export const BUCKET_ORDER: ConvBucket[] = ["today", "yesterday", "week", "older"];

export const BUCKET_LABEL: Record<ConvBucket, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This Week",
  older: "Older",
};

/** Heading of the category that holds chats belonging to no project. */
export const NORMAL_GROUP_LABEL = "Normal Chats";

/**
 * Which category a chat belongs to. Only a project record that still exists owns
 * a chat: deleting a project deliberately never writes to the conversation
 * registry, so its chats are left with an id that resolves to nothing, and
 * resolving it against the live directory at read time is what makes them Normal
 * Chats — the same orphan semantics the project registry applies to tasks,
 * documents, memories and agents. Archiving is not deleting: an archived project
 * still owns its chats, so their association survives visibly and unchanged.
 */
function ownerOf(
  conversation: Conversation,
  projectNameOf: (projectId: string) => string | undefined,
): { projectId: string; label: string } | undefined {
  if (!conversation.projectId) return undefined;
  const label = projectNameOf(conversation.projectId);
  return label ? { projectId: conversation.projectId, label } : undefined;
}

/** One category of the conversation library. */
export type ConversationGroup = {
  key: string;
  kind: "normal" | "project";
  label: string;
  projectId?: string;
  conversations: Conversation[];
};

/**
 * The library split the global Workspace shows: Normal Chats first, then one
 * heading per project that actually has chats, newest project first. A chat is
 * counted once and only once — categories are a view over the one registry, never
 * a copy — and every category ranks its chats through `rankConversations`, so a
 * pinned chat stays at the top of its own category rather than the whole rail.
 */
export function ownershipGroups(
  list: Conversation[],
  projectNameOf: (projectId: string) => string | undefined,
): ConversationGroup[] {
  const found = new Map<string, ConversationGroup>();
  for (const conversation of list) {
    const owner = ownerOf(conversation, projectNameOf);
    const key = owner ? `project:${owner.projectId}` : "normal";
    let group = found.get(key);
    if (!group) {
      group = {
        key,
        kind: owner ? ("project" as const) : ("normal" as const),
        label: owner ? owner.label : NORMAL_GROUP_LABEL,
        projectId: owner?.projectId,
        conversations: [],
      };
      found.set(key, group);
    }
    group.conversations.push(conversation);
  }
  const ranked = [...found.values()].map((group) => ({
    ...group,
    conversations: rankConversations(group.conversations),
  }));
  const newest = (group: ConversationGroup) =>
    group.conversations.reduce((best, c) => Math.max(best, stamp(c.updatedAt)), 0);
  const projects = ranked
    .filter((group) => group.kind === "project")
    .sort((a, b) => newest(b) - newest(a) || a.label.localeCompare(b.label));
  return [...ranked.filter((group) => group.kind === "normal"), ...projects];
}

/** The rail's shape inside one category: the pinned run, then the recency buckets. */
export type RailSections = {
  pinned: Conversation[];
  buckets: { bucket: ConvBucket; conversations: Conversation[] }[];
};

/**
 * The one sectioning the rail uses everywhere — each category of the global
 * Workspace and a project Workspace's own flat list both come through here, so
 * the buckets and the pinned run cannot drift between the two surfaces. Only
 * buckets that hold a chat are announced.
 */
export function railSections(conversations: Conversation[], now = Date.now()): RailSections {
  const ordered = rankConversations(conversations);
  const pinned = ordered.filter((conversation) => conversation.pinned);
  const rest = ordered.filter((conversation) => !conversation.pinned);
  return {
    pinned,
    buckets: BUCKET_ORDER.map((bucket) => ({
      bucket,
      conversations: rest.filter((conversation) => bucketOf(conversation.updatedAt, now) === bucket),
    })).filter((section) => section.conversations.length > 0),
  };
}

/** Why one chat matched: a title hit needs no excerpt, a body hit shows its own. */
export type ConversationMatch = { conversation: Conversation; snippet?: string };

function excerpt(text: string, term: string): string | undefined {
  const flat = text.replace(/\s+/g, " ");
  const at = flat.toLowerCase().indexOf(term);
  if (at < 0) return undefined;
  const start = Math.max(0, at - 24);
  const end = Math.min(flat.length, at + term.length + 40);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end).trim()}${end < flat.length ? "…" : ""}`;
}

/**
 * The shared matcher: title first, then any message body, case-insensitive. An
 * empty term matches nothing — the caller shows the unfiltered list instead of
 * pretending a blank box is a query. Archived state is not consulted here; the
 * rail searches its archived section with the same matcher, so scoping stays
 * with the surface that owns it.
 */
export function matchConversation(
  conversation: Conversation,
  term: string,
): ConversationMatch | null {
  const query = (term ?? "").trim().toLowerCase();
  if (!query) return null;
  if ((conversation.title ?? "").toLowerCase().includes(query)) return { conversation };
  for (const message of conversation.messages ?? []) {
    const snippet = excerpt(message?.content ?? "", query);
    if (snippet) return { conversation, snippet };
  }
  return null;
}

export function matchesConversation(conversation: Conversation, term: string): boolean {
  return matchConversation(conversation, term) !== null;
}

/** Ranked hits for a term, or the whole ranked list when the term is blank. */
export function searchConversations(list: Conversation[], term: string): ConversationMatch[] {
  const ranked = rankConversations(list);
  const query = (term ?? "").trim();
  if (!query) return ranked.map((conversation) => ({ conversation }));
  const hits: ConversationMatch[] = [];
  for (const conversation of ranked) {
    const hit = matchConversation(conversation, query);
    if (hit) hits.push(hit);
  }
  return hits;
}
