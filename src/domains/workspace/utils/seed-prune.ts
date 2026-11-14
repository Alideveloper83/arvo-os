import type { Conversation } from "../types/workspace.types";

/**
 * Chat ids used by the demo seeds before Feature 003. The registry adopts seeds
 * once, so a browser that already persisted them keeps them for good unless the
 * stored document is pruned by identity; the current samples use their own ids
 * and are deliberately absent from this list.
 */
export const LEGACY_SEED_CHAT_IDS = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"] as const;

/**
 * Drop the demo records a browser can no longer be shown: superseded seed chats
 * and chats attached to a retired demo project. `retiredIds` is consulted when a
 * record resolved an id, and `retiredNames` only when it never did — so a project
 * a user happens to name like a retired sample keeps its own conversations.
 * Idempotent, and it never mutates its input.
 */
export function pruneSeedChats(
  list: Conversation[],
  retiredIds: readonly string[],
  retiredNames: readonly string[],
  legacyChatIds: readonly string[] = LEGACY_SEED_CHAT_IDS,
): Conversation[] {
  const ids = new Set<string>(retiredIds);
  const names = new Set<string>(retiredNames);
  const legacy = new Set<string>(legacyChatIds);
  return list.filter(
    (conversation) =>
      !legacy.has(conversation.id) &&
      (conversation.projectId
        ? !ids.has(conversation.projectId)
        : !names.has(conversation.project ?? "")),
  );
}
