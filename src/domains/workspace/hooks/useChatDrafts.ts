import { useState } from "react";
import type { Message } from "../types/workspace.types";

export type ChatDraft = { text: string; attachments: Message["attachments"] };

const EMPTY: ChatDraft = { text: "", attachments: undefined };

/**
 * Unsent composer content, keyed per conversation.
 *
 * One shared buffer would let a draft written in one chat be sent into another,
 * and switching away would silently throw the text away. Both are the same bug:
 * unsent input belongs to the chat it was typed in.
 *
 * In-memory by design — a draft is not user data the registry has to survive a
 * reload for, and persisting it would add a second write path to the chat store.
 */
export function useChatDrafts(conversationId: string) {
  const [drafts, setDrafts] = useState<Record<string, ChatDraft>>({});
  const patch = (next: Partial<ChatDraft>) =>
    setDrafts((prev) => ({ ...prev, [conversationId]: { ...(prev[conversationId] ?? EMPTY), ...next } }));

  return {
    draft: drafts[conversationId] ?? EMPTY,
    setText: (text: string) => patch({ text }),
    setAttachments: (attachments: Message["attachments"]) => patch({ attachments }),
    clear: () => setDrafts((prev) => (prev[conversationId] ? { ...prev, [conversationId]: EMPTY } : prev)),
  };
}
