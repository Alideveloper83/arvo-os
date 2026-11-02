import { toast } from "sonner";
import {
  createConversation, findConversation, removeConversation, togglePin, updateConversation,
} from "../state/conversation-store";
import { copyText } from "@/shared/utils/clipboard";
import { findProject } from "@/domains/projects";
import type { Conversation } from "../types/workspace.types";

const FAIL = "Couldn't save — browser storage is full or blocked.";

type Params = {
  /** Scoped list — used for duplicate source lookup and the active fallback. */
  conversations: Conversation[];
  activeId: string;
  projectId?: string;
  model: string;
  setActiveId: (id: string) => void;
};

export function useWorkspaceActions({ conversations, activeId, projectId, model, setActiveId }: Params) {
  const newChat = () => {
    const created = createConversation({
      title: "New chat",
      model,
      projectId,
      project: projectId ? findProject(projectId)?.name : undefined,
    });
    if (!created) {
      toast.error(FAIL);
      return;
    }
    setActiveId(created.id);
    toast.success("New chat created");
  };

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

  const copyChatLink = (id: string) => {
    void copyText(chatLink(id), "Link copied");
  };

  const toggleChatPin = (id: string) => {
    if (!togglePin(id)) toast.error(FAIL);
  };

  const continueChat = (id: string) => {
    setActiveId(id);
    toast(`Continuing "${conversations.find((c) => c.id === id)?.title ?? ""}"`);
  };

  return { newChat, renameChat, deleteChat, duplicateChat, archiveChat, copyChatLink, toggleChatPin, continueChat };
}
