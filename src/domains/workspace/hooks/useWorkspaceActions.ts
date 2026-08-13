import { toast } from "sonner";
import type { Conversation } from "../types/workspace.types";

type Params = {
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  activeId: string;
  setActiveId: (id: string) => void;
  updateConv: (id: string, fn: (c: Conversation) => Conversation) => void;
  model: string;
};

export function useWorkspaceActions({ conversations, setConversations, activeId, setActiveId, updateConv, model }: Params) {
  const newChat = () => {
    const id = crypto.randomUUID();
    setConversations((cs) => [{ id, title: "New chat", pinned: false, updatedAt: "now", bucket: "today", model, messages: [] }, ...cs]);
    setActiveId(id);
    toast.success("New chat created");
  };

  const renameChat = (id: string) => {
    const next = prompt("Rename chat:");
    if (next?.trim()) { updateConv(id, (c) => ({ ...c, title: next.trim() })); toast("Chat renamed"); }
  };

  const deleteChat = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) {
      const next = conversations.find((c) => c.id !== id);
      if (next) setActiveId(next.id);
    }
    toast("Chat deleted");
  };

  const duplicateChat = (id: string) => {
    const src = conversations.find((c) => c.id === id);
    if (!src) return;
    const clone: Conversation = { ...src, id: crypto.randomUUID(), title: `${src.title} (copy)`, pinned: false, updatedAt: "now", bucket: "today" };
    setConversations((cs) => [clone, ...cs]);
    setActiveId(clone.id);
    toast.success("Chat duplicated");
  };

  const archiveChat = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    toast("Chat archived");
  };

  const copyChatLink = (id: string) => {
    navigator.clipboard.writeText(`${location.origin}/workspace#${id}`);
    toast.success("Link copied");
  };

  const togglePin = (id: string) => updateConv(id, (c) => ({ ...c, pinned: !c.pinned }));

  const continueChat = (id: string) => {
    setActiveId(id);
    toast(`Continuing "${conversations.find((c) => c.id === id)?.title ?? ""}"`);
  };

  return { newChat, renameChat, deleteChat, duplicateChat, archiveChat, copyChatLink, togglePin, continueChat };
}
