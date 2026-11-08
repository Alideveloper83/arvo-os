import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import {
  abandonReply, beginExchange, beginReply, cancelReply, completeReply, createConversation, dropReply,
  getConversations, getServerConversations, resetReplyForRetry, setMessageFeedback,
  stagePromptHandoff, streamReplyContent, subscribeConversations, takePromptHandoff,
} from "../state/conversation-store";
import { findProject } from "@/app/read-models";
import { deriveTitle, DRAFT_CHAT_ID } from "../utils/conversation-query";
import { mockAIReply } from "../utils/workspace.utils";
import type { Conversation, Message, MessageFeedback } from "../types/workspace.types";

const FAIL = "Couldn't save — browser storage is full or blocked.";

/** One mock reply in flight per tab; the ref identity doubles as its cancel token. */
type Stream = {
  timer: number;
  conversationId: string;
  replyId: string;
  userText: string;
  full: string;
  index: number;
  partial: string;
  /** Set when the request arrived through a prompt handoff, so it can be re-staged. */
  fromHandoff: boolean;
};

/** Why a reply stopped, which decides whether its empty placeholder is kept. */
type StreamEnd = "stop" | "replace" | "unmount";

/**
 * Ends the in-flight reply. Anything the user already saw is persisted and
 * flagged interrupted. A press of Stop is itself an answer the user asked for,
 * so a reply stopped before its first character is kept as an explicitly
 * interrupted empty record rather than dropped — Retry has to have something to
 * act on. A reply that never started because the tab moved on (a new request in
 * the same chat, or navigating away) keeps nothing, and a handed-off prompt is
 * staged again so a remounted thread can pick it up.
 */
function endStream(ref: { current: Stream | null }, reason: StreamEnd): void {
  const active = ref.current;
  if (!active) return;
  window.clearTimeout(active.timer);
  ref.current = null;
  if (active.partial !== "" || reason === "stop") {
    cancelReply(active.conversationId, active.replyId, active.partial);
    return;
  }
  dropReply(active.conversationId, active.replyId);
  if (active.fromHandoff) stagePromptHandoff({ conversationId: active.conversationId, text: active.userText });
}

/**
 * Reactive view over the authoritative conversation registry, scoped to one
 * context: `projectId` set = that project's Workspace, `projectId` undefined =
 * the global Workspace (which shows every chat, global or project-associated).
 *
 * `draftProjectId` is the scope chosen for the chat that does not exist yet. It
 * is deliberately separate from `projectId`, which decides what the rail *lists*:
 * picking a project for a draft must not narrow the rail to that project.
 *
 * Owns this tab's mock reply lifecycle: it can be stopped (`stopStream`) or
 * retried (`retryReply`), and either way the text already shown to the user is
 * persisted instead of discarded.
 */
export function useConversations(projectId?: string, draftProjectId?: string) {
  const all = useSyncExternalStore(subscribeConversations, getConversations, getServerConversations);
  const conversations = useMemo(
    () => all.filter((c) => !c.archived && (projectId == null || c.projectId === projectId)),
    [all, projectId],
  );
  // Kept reachable (with an Unarchive path) so archiving is never a dead end.
  const archivedChats = useMemo(
    () => all.filter((c) => c.archived && (projectId == null || c.projectId === projectId)),
    [all, projectId],
  );
  const [activeId, setActiveId] = useState("");
  // The draft is a selection without a record: `newChat` and `#new` both land here,
  // and the conversation only exists once a send has somewhere to be written.
  const isDraft = activeId === DRAFT_CHAT_ID;
  const active = isDraft
    ? undefined
    : (conversations.find((c) => c.id === activeId) ?? conversations[0]);

  // The URL fragment is both how a chat is addressed from outside (pasted link,
  // search result, palette) and the record of which chat this tab is showing.
  // `consumed` is what keeps those two directions from fighting over `activeId`:
  // a fragment this tab has not consumed yet is a command to select, anything
  // else (including a fragment this tab just wrote) is ignored.
  // `routerLocation` is a change signal only — router navigations never fire
  // hashchange, so their fragment has to be picked up through the router.
  const routerLocation = useRouterState({ select: (s) => s.location });
  const consumed = useRef("");
  useEffect(() => {
    const inScope = new Set(conversations.map((c) => c.id));
    const select = () => {
      const id = window.location.hash.replace(/^#/, "");
      // Anything this tab has already consumed, and any id outside this scope, is
      // noise. The reserved draft token is the one fragment with no record behind
      // it, so it is matched by name rather than against the id set.
      if (!id || id === consumed.current) return;
      if (id !== DRAFT_CHAT_ID && !inScope.has(id)) return;
      consumed.current = id;
      setActiveId((prev) => (prev === id ? prev : id));
    };
    select();
    window.addEventListener("hashchange", select);
    window.addEventListener("popstate", select);
    return () => {
      window.removeEventListener("hashchange", select);
      window.removeEventListener("popstate", select);
    };
  }, [routerLocation, conversations]);

  // …and a chat selected in place (sidebar row, New chat) is written back into the
  // fragment. Left stale, jumping to the chat the URL still names is a silent
  // no-op: assigning a fragment the URL already holds fires no event. The draft
  // publishes its reserved token, so a reload or a pasted link lands on the draft
  // rather than on whichever chat happens to sort first.
  // replaceState updates the address without a history entry or a hashchange.
  const activeChatId = active?.id ?? (isDraft ? DRAFT_CHAT_ID : "");
  useEffect(() => {
    if (!activeChatId) return;
    consumed.current = activeChatId;
    const target = `#${activeChatId}`;
    if (window.location.hash === target) return;
    history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${target}`);
  }, [activeChatId]);

  const stream = useRef<Stream | null>(null);

  /** Mock token stream: memory-only ticks, one persisted commit at the end. */
  const startStream = (conversationId: string, replyId: string, userText: string, fromHandoff = false) => {
    const state: Stream = {
      timer: 0, conversationId, replyId, userText, fromHandoff,
      full: mockAIReply(userText), index: 0, partial: "",
    };
    stream.current = state;
    const tick = () => {
      if (stream.current !== state) return;
      // ~45 chars/second: readable typewriter pacing, and a window long enough
      // for the request to actually be cancellable.
      state.index = Math.min(state.full.length, state.index + 1 + Math.floor(Math.random() * 3));
      state.partial = state.full.slice(0, state.index);
      if (state.index < state.full.length) {
        streamReplyContent(conversationId, replyId, state.partial);
        state.timer = window.setTimeout(tick, 45);
        return;
      }
      stream.current = null;
      if (!completeReply(conversationId, replyId, state.full)) {
        abandonReply(conversationId, replyId);
        toast.error(FAIL);
      }
    };
    state.timer = window.setTimeout(tick, 200);
  };

  /**
   * Returns whether the exchange actually reached the registry, so the composer
   * can keep unsent text when it did not. A chat created here takes the scope the
   * user is directing it at: the draft's chosen project in the global Workspace,
   * otherwise the project whose Workspace is mounted.
   */
  const sendMessage = (text: string): boolean => {
    // A new request replaces whatever this tab was still streaming; its partial
    // is persisted as interrupted rather than dropped.
    endStream(stream, "replace");
    let target = active;
    if (!target) {
      const scopeId = draftProjectId ?? projectId;
      const created = createConversation({
        title: deriveTitle(text),
        // Settings owns the model preference and Workspace offers no model
        // choice, so a chat records that preference or nothing at all — never a
        // name this screen invented.
        model: readJSON<string | undefined>(storageKeys.settings.defaultModel, undefined),
        projectId: scopeId,
        project: scopeId ? findProject(scopeId)?.name : undefined,
      });
      if (!created) {
        toast.error(FAIL);
        return false;
      }
      setActiveId(created.id);
      target = created;
    }
    const conversationId = target.id;
    const now = new Date().toISOString();
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text, createdAt: now };
    const replyId = crypto.randomUUID();
    if (!beginExchange(conversationId, userMsg, { id: replyId, role: "assistant", content: "", createdAt: now })) {
      toast.error(FAIL);
      return false;
    }
    startStream(conversationId, replyId, text);
    return true;
  };

  const retryReply = (conversationId: string, replyId: string, userText: string) => {
    if (stream.current) return;
    if (!userText) return;
    if (!resetReplyForRetry(conversationId, replyId)) return;
    startStream(conversationId, replyId, userText);
  };

  const stopStream = () => endStream(stream, "stop");

  /** Returns whether the rating actually reached the registry (never a local echo). */
  const rateReply = (conversationId: string, replyId: string, feedback: MessageFeedback | null) => {
    if (!setMessageFeedback(conversationId, replyId, feedback)) {
      toast.error(FAIL);
      return false;
    }
    return true;
  };

  // A prompt handed over by another screen (Home composer) already owns its chat
  // and its stored user message — this thread only starts the answer. Navigating
  // in from Home remounts this thread once, so a handoff that never produced text
  // is re-staged by endStream and picked up again here.
  useEffect(() => {
    const staged = takePromptHandoff();
    if (!staged) return;
    const replyId = crypto.randomUUID();
    const placeholder: Message = { id: replyId, role: "assistant", content: "", createdAt: new Date().toISOString() };
    if (!beginReply(staged.conversationId, placeholder)) return;
    startStream(staged.conversationId, replyId, staged.text, true);
  }, []);

  // Navigating away mid-reply must not leave a phantom in-flight message behind.
  useEffect(() => () => endStream(stream, "unmount"), []);

  return {
    conversations, archivedChats, active, activeId, activeChatId, setActiveId,
    sendMessage, retryReply, stopStream, rateReply,
  };
}
