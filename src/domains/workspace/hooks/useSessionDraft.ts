import { useEffect, useState } from "react";
import {
  readSessionJSON,
  removeSession,
  storageKeys,
  writeSessionJSON,
} from "@/infrastructure/persistence";

export type ChatDraft = { text: string };

const EMPTY: ChatDraft = { text: "" };
const KEY = storageKeys.workspace.drafts;

type DraftMap = Record<string, ChatDraft>;

/** Only a record this hook wrote can come back — a stale entry must not put a non-string into the composer. */
function isDraft(value: unknown): value is ChatDraft {
  return !!value && typeof value === "object" && typeof (value as ChatDraft).text === "string";
}

function readAll(): DraftMap {
  // A blocked or corrupt store is the browser's problem, not the user's: the draft
  // lives in memory for this mount and nothing claims it was saved.
  const parsed: unknown = readSessionJSON<DraftMap | null>(KEY, null);
  if (!parsed || typeof parsed !== "object") return {};
  const out: DraftMap = {};
  for (const [id, draft] of Object.entries(parsed)) if (isDraft(draft)) out[id] = draft;
  return out;
}

function writeAll(map: DraftMap): void {
  if (Object.keys(map).length === 0) removeSession(KEY);
  else writeSessionJSON(KEY, map);
}

/**
 * Unsent composer content, keyed per conversation and held for this tab.
 *
 * A draft has two owners: the chat it was typed in, because one shared buffer
 * would let text written in chat A be sent into chat B; and the tab that typed
 * it, because reloading must not throw the text away while a second tab must not
 * inherit it. sessionStorage is the only browser store with exactly that
 * lifetime, so the map lives there — never in the conversation registry, which
 * is chat data and cannot afford a second write path beside its compare-and-swap.
 */
export function useSessionDraft(conversationId: string) {
  const [drafts, setDrafts] = useState<DraftMap>(readAll);

  useEffect(() => {
    writeAll(drafts);
  }, [drafts]);

  /** An emptied draft drops its key, so the map holds only chats with something unsent. */
  const patch = (text: string) =>
    setDrafts((prev) => {
      const rest: DraftMap = {};
      for (const [id, draft] of Object.entries(prev)) if (id !== conversationId) rest[id] = draft;
      return text ? { ...rest, [conversationId]: { text } } : rest;
    });

  return {
    draft: drafts[conversationId] ?? EMPTY,
    setText: patch,
  };
}
