import { useMemo } from "react";
import { initialConversations, type Conversation } from "@/domains/workspace";

/**
 * Application-level read model for workspace conversations. Lets the app shell
 * and the command palette offer chats as search results without depending on
 * the workspace domain's dataset.
 */
export type { Conversation };

/** Most recent conversations for search surfaces. */
export function getRecentConversations(limit?: number): Conversation[] {
  return limit == null ? initialConversations : initialConversations.slice(0, limit);
}

export function useRecentConversations(limit?: number): Conversation[] {
  return useMemo(() => getRecentConversations(limit), [limit]);
}
