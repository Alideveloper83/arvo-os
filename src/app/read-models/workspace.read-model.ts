import { useMemo, useSyncExternalStore } from "react";
import {
  getConversations, getServerConversations, subscribeConversations,
} from "@/domains/workspace/state/conversation-store";
import { formatConversationTime } from "@/domains/workspace/utils/workspace.utils";
import type { Conversation } from "@/domains/workspace/types/workspace.types";

/**
 * Application-level read model for workspace conversations. Search surfaces
 * (global search, command palette) reach the authoritative store through this
 * seam only — never the raw seed dataset.
 */
export type { Conversation };
export { formatConversationTime };

/** Archived chats are hidden from every consumer, not just the sidebar. */
function visible(conversations: Conversation[]): Conversation[] {
  return conversations.filter((c) => !c.archived);
}

/** Where a chat should be opened: its project's Workspace, or the global one. */
export function conversationWorkPath(conversation: Conversation): string {
  return conversation.projectId ? `/projects/${conversation.projectId}/workspace` : "/workspace";
}

/** Deep-link hash that makes the Workspace select this exact chat. */
export function conversationWorkHash(conversation: Conversation): string {
  return conversation.id;
}

export function useRecentConversations(limit?: number): Conversation[] {
  const all = useSyncExternalStore(subscribeConversations, getConversations, getServerConversations);
  return useMemo(() => {
    const list = visible(all);
    return limit == null ? list : list.slice(0, limit);
  }, [all, limit]);
}

/** Chat count (archived included) — the delete-impact preview for a project. */
export function useProjectChatCount(projectId: string): number {
  const all = useSyncExternalStore(subscribeConversations, getConversations, getServerConversations);
  return useMemo(() => all.filter((c) => c.projectId === projectId).length, [all, projectId]);
}
