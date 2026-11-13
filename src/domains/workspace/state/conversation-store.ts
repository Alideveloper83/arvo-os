import { createRevisionedDoc, isBrowser, storageKeys } from "@/infrastructure/persistence";
import { notifyStorageConflict } from "@/shared/state/storage-conflict";
import { retiredProjectSeeds } from "@/app/read-models/projects.read-model";
import { pruneSeedChats } from "../utils/seed-prune";
import type { Conversation, Message, MessageFeedback } from "../types/workspace.types";

/**
 * The single authoritative conversation registry for the whole application.
 *
 * `arvo:conversations` holds the complete current list — seeded chats adopted
 * on first run, user-created global and project chats, and every
 * create/rename/pin/archive/delete/message mutation. After migration the
 * persisted registry is the truth: deleted seed chats never resurrect from
 * `workspace.mock.ts` on a later load.
 *
 * Migration: there is no legacy persisted chat state (conversations used to
 * live only in component state), so first run adopts the seeds once and
 * backfills `projectId` by matching each seed's project *name* against the
 * project registry. The global Workspace and every Project Workspace read the
 * same snapshot; they differ only by filtering on `projectId` (undefined =
 * global).
 *
 * Request lifecycle: the user message and an empty reply placeholder are
 * persisted when a send starts; the streamed text lives in memory while tokens
 * arrive (30ms ticks would thrash localStorage) and is persisted exactly once
 * when the reply completes. A reply that cannot finish — Stop pressed, thread
 * unmounted, page hidden — is persisted with the text that actually reached the
 * user and flagged `interrupted`, so a shown response is never silently
 * discarded. Pressing Stop is a decision about a request, not about a draft: a
 * reply stopped before its first character is kept as an empty interrupted
 * record, because the chat has to show that outcome and Retry has to have
 * something to act on.
 *
 * Project lifecycle: deleting a Project deliberately does NOT delete its
 * conversations (no cascade system in this scope). Such chats become orphans:
 * they keep showing in the global Workspace under their denormalised project
 * name and can never re-enter a project Workspace, because project ids are
 * unique and never reused.
 *
 * Cross-tab integrity: one document holds every chat, so a blind write from a
 * stale tab would delete another tab's conversations. Persisted commits go
 * through a revisioned compare-and-swap and re-apply their own change over the
 * newer document; `storage` events pull other tabs' writes in live (never while
 * this tab is mid-stream, because a streamed reply only exists in memory).
 */

const REGISTRY_KEY = storageKeys.conversations.registry;

type Listener = () => void;

const listeners = new Set<Listener>();

/** Server/hydration fallback — must stay referentially stable. */
const serverSnapshot: Conversation[] = [];

let conversations: Conversation[] = serverSnapshot;
let loaded = false;

const BUCKETS = new Set(["today", "yesterday", "week", "older"]);

/** Demo chats carry their own id when they have one; a bare name is resolved. */
function seedChats(): Conversation[] {
  return [];
}

/**
 * Chats seeded against a demo project that has since been retired, and chats
 * from the superseded seed set, cannot vanish by shrinking the seed list — this
 * registry adopts its seeds once, exactly like the project registry — so they
 * are pruned from the stored document instead. Matching is on the resolved
 * `projectId`; the retired *name* is only consulted for a record that never
 * resolved an id, so a project a user happens to name the same way keeps its
 * own chats.
 */
function pruneSeedChatsFromStorage(list: Conversation[]): Conversation[] {
  const retired = retiredProjectSeeds();
  return pruneSeedChats(list, retired.projectIds, retired.projectNames);
}

/**
 * Add any current demo chat the document has never carried. Only reached after a
 * prune actually removed a sample, i.e. when the document was still on the old
 * seed set — so a chat the user deleted stays deleted instead of resurrecting.
 */
function adoptMissingSeeds(list: Conversation[]): Conversation[] {
  const present = new Set(list.map((conversation) => conversation.id));
  const missing = seedChats().filter((seed) => !present.has(seed.id));
  return missing.length ? [...missing, ...list] : list;
}

/** Defence in depth: coerce each stored record into a usable Conversation. */
function normalizeMessage(raw: Message): Message {
  // A hand-edited or legacy record can only ever rate a reply up or down.
  const feedback = raw.feedback === "up" || raw.feedback === "down" ? raw.feedback : undefined;
  // A stored `pending` reply is a stream that ended before its final commit.
  if (raw.role === "assistant" && raw.pending === true)
    return { ...raw, feedback, pending: false, interrupted: true };
  return feedback === raw.feedback ? raw : { ...raw, feedback };
}

function normalize(raw: Conversation): Conversation {
  return {
    ...raw,
    pinned: raw.pinned === true,
    archived: raw.archived === true,
    bucket: BUCKETS.has(raw.bucket ?? "") ? raw.bucket : undefined,
    messages: Array.isArray(raw.messages)
      ? raw.messages
          .filter((m) => !!m && typeof m.id === "string" && typeof m.content === "string")
          .map(normalizeMessage)
      : [],
  };
}

/** Returns null only when the stored value is unusable (not an array). */
function parseStored(raw: unknown): Conversation[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter(
      (item): item is Conversation =>
        !!item && typeof item === "object" &&
        typeof (item as Conversation).id === "string" &&
        typeof (item as Conversation).title === "string",
    )
    .map(normalize);
}

const doc = createRevisionedDoc<Conversation[]>(REGISTRY_KEY, parseStored);

function ensureLoaded(): void {
  if (loaded || !isBrowser()) return;
  const stored = doc.load();
  if (stored == null) {
    conversations = seedChats();
    doc.save(conversations);
  } else {
    const kept = pruneSeedChatsFromStorage(stored);
    // Removing a sample is the signal that this document still carries the
    // superseded seed set, so it moves onto the current one in the same write.
    // A document with nothing to prune is left alone: a chat the user deleted
    // is never re-added.
    conversations = kept.length === stored.length ? kept : adoptMissingSeeds(kept);
    if (conversations.length !== stored.length) doc.save(conversations);
  }
  loaded = true;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

/** `(prev) => next`, or `null` when the change does not apply (unknown chat id). */
type ThreadTransform = (prev: Conversation[]) => Conversation[] | null;

/** True while this tab holds an in-flight reply that exists only in memory. */
const isStreaming = (list: Conversation[]) =>
  list.some((conversation) => conversation.messages.some((m) => m.role === "assistant" && m.pending === true));

/**
 * Whether one reply may still be written by the stream that owns it. Only a reply
 * still marked `pending` is live: once it settles — completed, cancelled by Stop,
 * or flushed when the tab went away — the record is final, so a late timer
 * callback can neither restate its text nor clear its interrupted flag.
 */
function replyWriteState(conversationId: string, replyId: string): "live" | "settled" | "absent" {
  const message = findConversation(conversationId)?.messages.find((m) => m.id === replyId);
  if (!message) return "absent";
  return message.pending === true ? "live" : "settled";
}

/**
 * Write-first commit: memory (and therefore every subscriber's UI) only moves
 * when the registry write actually persisted. `persist: false` is the
 * memory-only streaming tick, intentionally never written.
 *
 * A revision conflict adopts the newer registry and re-applies the same
 * transform over it, so another tab's chat survives our write instead of being
 * silently replaced.
 */
function mutate(transform: ThreadTransform, persist: boolean): boolean {
  ensureLoaded();
  if (!persist) {
    const next = transform(conversations);
    if (next == null) return false;
    conversations = next;
    emit();
    return true;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const next = transform(conversations);
    if (next == null) return false;
    if (next === conversations) return true;
    const result = doc.save(next);
    if (result.status === "ok") {
      conversations = next;
      emit();
      return true;
    }
    // Storage failure: memory keeps the last persisted truth.
    if (result.status === "error") return false;
    if (result.latest == null) break;
    conversations = result.latest;
    emit();
  }
  notifyStorageConflict();
  return false;
}

function touch(id: string, fn: (c: Conversation) => Conversation, persist: boolean): boolean {
  return mutate(
    (prev) => {
      if (!prev.some((conversation) => conversation.id === id)) return null;
      return prev.map((conversation) => (conversation.id === id ? fn(conversation) : conversation));
    },
    persist,
  );
}

// Another tab's write lands here: adopt it so the sidebar and thread converge —
// but never mid-stream, where this tab holds content storage cannot represent.
doc.subscribeExternal(() => {
  if (!loaded || isStreaming(conversations)) return;
  const { value, stale } = doc.current();
  if (!stale || value == null) return;
  conversations = value;
  emit();
});

ensureLoaded();

export function subscribeConversations(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getConversations(): Conversation[] {
  ensureLoaded();
  return conversations;
}

/** Stable snapshot for SSR/hydration (`useSyncExternalStore`). */
export function getServerConversations(): Conversation[] {
  return serverSnapshot;
}

/** Reset only this tab's runtime snapshot; persisted conversations stay untouched. */
export function resetConversationRuntime(): void {
  conversations = serverSnapshot;
  loaded = true;
  emit();
}

export function findConversation(id: string): Conversation | undefined {
  return getConversations().find((conversation) => conversation.id === id);
}

export type NewConversationInput = {
  title: string;
  model?: string;
  projectId?: string;
  project?: string;
  messages?: Message[];
  pinned?: boolean;
};

/** Returns the created chat only when the write actually persisted. */
export function createConversation(input: NewConversationInput): Conversation | null {
  ensureLoaded();
  const now = new Date().toISOString();
  const messages = input.messages ?? [];
  const conversation: Conversation = {
    id: crypto.randomUUID(),
    origin: "user",
    title: input.title,
    pinned: input.pinned ?? false,
    archived: false,
    updatedAt: now,
    createdAt: now,
    model: input.model,
    projectId: input.projectId,
    project: input.project,
    preview: messages[messages.length - 1]?.content,
    messages,
  };
  return mutate((prev) => [conversation, ...prev], true) ? conversation : null;
}

/** Persist a user message without inventing an assistant response. */
export function appendUserMessage(id: string, message: Message): boolean {
  return touch(id, (conversation) => ({
    ...conversation,
    messages: [...conversation.messages, message],
    preview: message.content,
    updatedAt: message.createdAt,
  }), true);
}

export function updateConversation(id: string, patch: Partial<Conversation>): boolean {
  return touch(id, (conversation) => ({ ...conversation, ...patch }), true);
}

export function removeConversation(id: string): boolean {
  return mutate((prev) => prev.filter((conversation) => conversation.id !== id), true);
}

/**
 * Move a chat to another project, or to none when `projectId` is undefined —
 * which is also the recovery path for a chat left behind by a deleted project.
 * The denormalised name travels with the id so the global rail can never label
 * a chat with a project it no longer belongs to, and a refused write returns
 * false instead of pretending the chat moved.
 */
export function reassignConversation(
  id: string,
  projectId: string | undefined,
  project?: string,
): boolean {
  return touch(
    id,
    (conversation) => ({
      ...conversation,
      projectId,
      project: projectId ? project : undefined,
      updatedAt: new Date().toISOString(),
    }),
    true,
  );
}

/** Flip against the registry actually being written, not whatever this tab last read. */
export function togglePin(id: string): boolean {
  return touch(id, (conversation) => ({ ...conversation, pinned: !conversation.pinned }), true);
}

/**
 * Rate one assistant reply; `null` clears the rating, so re-clicking the active
 * button is an undo rather than a second opinion. A chat or reply that is no
 * longer in the registry fails the write, so the UI never reports a rating that
 * was not stored.
 */
export function setMessageFeedback(
  conversationId: string,
  messageId: string,
  feedback: MessageFeedback | null,
): boolean {
  const next = feedback ?? undefined;
  return mutate(
    (prev) => {
      const conversation = prev.find((item) => item.id === conversationId);
      if (!conversation) return null;
      if (!conversation.messages.some((message) => message.id === messageId)) return null;
      return prev.map((item) =>
        item.id !== conversationId
          ? item
          : {
              ...item,
              messages: item.messages.map((message) =>
                message.id === messageId ? { ...message, feedback: next } : message,
              ),
            },
      );
    },
    true,
  );
}

/**
 * Delete one request together with the answer it produced. The reply goes only
 * when it is the record immediately after the user message, so deleting an early
 * exchange in a longer thread never takes a later one with it.
 */
export function removeMessagePair(id: string, userMessageId: string): boolean {
  return mutate((prev) => {
    const conversation = prev.find((item) => item.id === id);
    if (!conversation) return null;
    const at = conversation.messages.findIndex((m) => m.id === userMessageId);
    if (at < 0) return null;
    const next = conversation.messages[at + 1];
    const paired = next && next.role === "assistant" ? next.id : undefined;
    const dropped = paired ? new Set([userMessageId, paired]) : new Set([userMessageId]);
    return prev.map((item) => {
      if (item.id !== id) return item;
      const messages = item.messages.filter((m) => !dropped.has(m.id));
      return { ...item, messages, preview: messages[messages.length - 1]?.content };
    });
  }, true);
}

/**
 * The reply this tab is streaming right now. Its text exists only in memory
 * until the final commit, so it must be flushed if the page goes away.
 */
let inFlight: { id: string; replyId: string; content: string } | null = null;

/** Persists the visible partial when a stream cannot complete (tab close / reload). */
function flushInFlight(): void {
  const reply = inFlight;
  inFlight = null;
  if (reply && reply.content !== "") cancelReply(reply.id, reply.replyId, reply.content);
}

if (isBrowser()) window.addEventListener("pagehide", flushInFlight);

/**
 * Cross-screen handoff (Home composer → Workspace): the calling screen creates
 * the chat with its first message already persisted, then stages the reply here
 * so the Workspace thread can start the assistant answer exactly once.
 */
export type PromptHandoff = { conversationId: string; text: string };

let handoff: PromptHandoff | null = null;

export function stagePromptHandoff(next: PromptHandoff): void {
  handoff = next;
}

/** Returns the staged handoff at most once. */
export function takePromptHandoff(): PromptHandoff | null {
  const current = handoff;
  handoff = null;
  return current;
}

/** Persisted step 1 of a reply into an already-stored user message. */
export function beginReply(id: string, replyPlaceholder: Message): boolean {
  const ok = touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: [...conversation.messages, { ...replyPlaceholder, pending: true }],
      updatedAt: replyPlaceholder.createdAt,
    }),
    true,
  );
  inFlight = ok ? { id, replyId: replyPlaceholder.id, content: "" } : null;
  return ok;
}

/** Persisted step 1 of a send: user message + pending reply placeholder + metadata. */
export function beginExchange(id: string, userMessage: Message, replyPlaceholder: Message): boolean {
  const ok = touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: [...conversation.messages, userMessage, { ...replyPlaceholder, pending: true }],
      updatedAt: userMessage.createdAt,
      preview: userMessage.content,
    }),
    true,
  );
  inFlight = ok ? { id, replyId: replyPlaceholder.id, content: "" } : null;
  return ok;
}

/** Memory-only streaming tick — intentionally not persisted, and never on a settled reply. */
export function streamReplyContent(id: string, replyId: string, content: string): void {
  if (replyWriteState(id, replyId) !== "live") return;
  if (inFlight?.replyId === replyId) inFlight = { ...inFlight, content };
  touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((m) => (m.id === replyId ? { ...m, content } : m)),
    }),
    false,
  );
}

/**
 * Persisted final commit: complete reply text + fresh timestamp + pending cleared.
 * Returns true for a reply that had already settled — the caller's outcome (a
 * finished record) holds — and false only when there is nothing to finish.
 */
export function completeReply(id: string, replyId: string, content: string): boolean {
  if (inFlight?.replyId === replyId) inFlight = null;
  const state = replyWriteState(id, replyId);
  if (state !== "live") return state === "settled";
  const now = new Date().toISOString();
  return touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((m) =>
        m.id === replyId ? { ...m, content, pending: false, interrupted: false } : m,
      ),
      updatedAt: now,
    }),
    true,
  );
}

/**
 * Persisted cancellation commit: keep whatever reached the user, mark it
 * interrupted. A reply stopped before its first token is kept empty on purpose —
 * the user asked, pressed Stop, and the chat has to show that outcome and offer
 * Retry instead of losing the request.
 */
export function cancelReply(id: string, replyId: string, content: string): boolean {
  if (inFlight?.replyId === replyId) inFlight = null;
  const state = replyWriteState(id, replyId);
  if (state !== "live") return state === "settled";
  const now = new Date().toISOString();
  return touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((m) =>
        m.id === replyId ? { ...m, content, pending: false, interrupted: true } : m,
      ),
      updatedAt: now,
    }),
    true,
  );
}

/** Re-arm an interrupted reply for another attempt: empty it, mark it in-flight again. */
export function resetReplyForRetry(id: string, replyId: string): boolean {
  const ok = touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((m) =>
        m.id === replyId ? { ...m, content: "", pending: true, interrupted: false } : m,
      ),
    }),
    true,
  );
  if (ok) inFlight = { id, replyId, content: "" };
  return ok;
}

/** Remove a reply that never produced any content (nothing was shown to keep). */
export function dropReply(id: string, replyId: string): boolean {
  if (inFlight?.replyId === replyId) inFlight = null;
  return mutate(
    (prev) => {
      if (!prev.some((conversation) => conversation.id === id)) return null;
      return prev.map((conversation) =>
        conversation.id === id
          ? { ...conversation, messages: conversation.messages.filter((m) => m.id !== replyId) }
          : conversation,
      );
    },
    true,
  );
}

/** Final commit failed (storage): keep whatever streamed, but stop presenting the reply as in-flight. Memory-only. */
export function abandonReply(id: string, replyId: string): void {
  if (inFlight?.replyId === replyId) inFlight = null;
  touch(
    id,
    (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((m) => (m.id === replyId ? { ...m, pending: false } : m)),
    }),
    false,
  );
}
