import { useState } from "react";
import { initialConversations } from "../data/workspace.mock";
import { mockAIReply } from "../utils/workspace.utils";
import type { Conversation, Message } from "../types/workspace.types";

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0].id);
  const active = conversations.find((c) => c.id === activeId)!;

  const updateConv = (id: string, fn: (c: Conversation) => Conversation) => {
    setConversations((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
  };

  const sendMessage = (text: string, attachments?: Message["attachments"]) => {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      attachments,
    };
    updateConv(activeId, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: "now", preview: text }));

    const replyId = crypto.randomUUID();
    updateConv(activeId, (c) => ({
      ...c,
      messages: [...c.messages, { id: replyId, role: "assistant", content: "", createdAt: "now" }],
    }));

    const full = mockAIReply(text);
    let i = 0;
    const tick = () => {
      i = Math.min(full.length, i + Math.max(2, Math.floor(Math.random() * 6)));
      updateConv(activeId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === replyId ? { ...m, content: full.slice(0, i) } : m)),
      }));
      if (i < full.length) setTimeout(tick, 30);
    };
    setTimeout(tick, 200);
  };

  return { conversations, setConversations, activeId, setActiveId, active, updateConv, sendMessage };
}
