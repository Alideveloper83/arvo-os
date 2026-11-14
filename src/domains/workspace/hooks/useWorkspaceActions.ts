import { toast } from "sonner";
import {
  createConversation,
  findConversation,
  reassignConversation,
  removeConversation,
  removeMessagePair,
  togglePin,
  updateConversation,
} from "../state/conversation-store";
import { copyText } from "@/shared/utils/clipboard";
import { findProject } from "@/app/read-models";
import { DRAFT_CHAT_ID } from "../utils/conversation-query";
import type { Conversation } from "../types/workspace.types";

const FAIL = "Couldn't save — browser storage is full or blocked.";

type Params = {
  /** Scoped list — used for duplicate source lookup and the active fallback. */
  conversations: Conversation[];
  activeId: string;
  setActiveId: (id: string) => void;
};

export function useWorkspaceActions({ conversations, activeId, setActiveId }: Params) {
  /**
   * Selecting the draft is a local act: it writes nothing, and a chat only reaches
   * the registry when the first send lands. Announcing "created" here would be a
   * claim about a record that does not exist.
   */
  const newChat = () => setActiveId(DRAFT_CHAT_ID);

  /** Driven by the rename dialog; returns whether the registry actually took it. */
  const renameChat = (id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return false;
    if (updateConversation(id, { title: trimmed })) {
      toast.success("Chat renamed");
      return true;
    }
    toast.error(FAIL);
    return false;
  };

  /** Called from the confirmation dialog only — the UI owns the "are you sure". */
  const deleteChat = (id: string) => {
    if (!removeConversation(id)) {
      toast.error(FAIL);
      return false;
    }
    if (id === activeId) {
      const fallback = conversations.find((c) => c.id !== id);
      if (fallback) setActiveId(fallback.id);
    }
    toast.success("Chat deleted");
    return true;
  };

  const duplicateChat = (id: string) => {
    const src = conversations.find((c) => c.id === id);
    if (!src) return;
    const clone = createConversation({
      title: `${src.title} (copy)`,
      model: src.model,
      projectId: src.projectId,
      project: src.project,
      messages: src.messages,
    });
    if (!clone) {
      toast.error(FAIL);
      return;
    }
    setActiveId(clone.id);
    toast.success("Chat duplicated");
  };

  const archiveChat = (id: string) => {
    const src = findConversation(id);
    if (!src) return;
    const next = !src.archived;
    if (updateConversation(id, { archived: next })) toast(next ? "Chat archived" : "Chat restored");
    else toast.error(FAIL);
  };

  /** Deep link that the Workspace hash effect really selects this chat with. */
  const chatLink = (id: string) => {
    const src = findConversation(id);
    const path = src?.projectId ? `/projects/${src.projectId}/workspace` : "/workspace";
    return `${location.origin}${path}#${id}`;
  };

  /**
   * A draft has no id, so it has no link: copying one would hand out an address
   * that resolves to whichever chat the fragment happens to match on arrival.
   */
  const copyChatLink = (id: string) => {
    if (!id || !findConversation(id)) {
      toast.error("Nothing to link yet — this draft is saved once you send.");
      return;
    }
    void copyText(chatLink(id), "Link copied");
  };

  const toggleChatPin = (id: string) => {
    if (!togglePin(id)) toast.error(FAIL);
  };

  /**
   * Point a persisted chat at another project, or at none. This is also the only
   * way to recover a chat left behind by a deleted project, so it has to report
   * the registry's answer rather than the intent: a refused write leaves the chat
   * exactly where it was and says so.
   */
  const setChatScope = (id: string, projectId: string | undefined) => {
    const name = projectId ? findProject(projectId)?.name : undefined;
    if (!reassignConversation(id, projectId, name)) {
      toast.error(FAIL);
      return false;
    }
    toast(projectId ? `Moved to ${name ?? "the project"}` : "Unassigned from any project");
    return true;
  };

  /**
   * Drop one request and the answer it produced. The dialog owns the confirmation;
   * this owns the registry write and its honest outcome — a refused write leaves
   * both messages exactly where they were.
   */
  const deleteMessage = (conversationId: string, userMessageId: string) => {
    if (!removeMessagePair(conversationId, userMessageId)) {
      toast.error(FAIL);
      return false;
    }
    toast.success("Message and its reply deleted");
    return true;
  };

  return {
    newChat,
    renameChat,
    deleteChat,
    duplicateChat,
    archiveChat,
    copyChatLink,
    toggleChatPin,
    setChatScope,
    deleteMessage,
  };
}
