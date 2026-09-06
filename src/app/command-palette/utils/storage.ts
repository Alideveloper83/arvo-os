import { readJSON, storageKeys, writeJSON } from "@/infrastructure/persistence";
import { MAX_RECENTS, type Recent } from "../types";

const { recents: RECENTS, history: HISTORY } = storageKeys.commandPalette;

export function loadRecents(): Recent[] {
  return readJSON<Recent[]>(RECENTS, []);
}

export function loadHistory(): string[] {
  return readJSON<string[]>(HISTORY, []);
}

export function pushRecent(r: Recent) {
  const list = loadRecents().filter((x) => x.id !== r.id);
  writeJSON(RECENTS, [r, ...list].slice(0, MAX_RECENTS));
}

export function pushHistory(id: string) {
  const list = loadHistory().filter((x) => x !== id);
  writeJSON(HISTORY, [id, ...list].slice(0, 20));
}
