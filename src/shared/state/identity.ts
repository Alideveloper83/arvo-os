import { useSyncExternalStore } from "react";
import { isBrowser, readJSON, storageKeys, writeJSONStrict } from "@/infrastructure/persistence";

/**
 * The single live identity store: display name + avatar, persisted at the
 * existing `arvo:settings:name` / `arvo:settings:avatar` keys. Identity here
 * Every surface (TopBar avatar, profile menu, Home greeting, Settings)
 * subscribes through this module, so a rename made anywhere is immediately
 * visible everywhere without a reload. Writes are write-first: memory and
 * subscribers only move when the storage write lands.
 */

export interface Identity {
  name: string;
  avatar: string | null;
}

/** SSR fallback used before client identity data loads. */
const SERVER_IDENTITY: Identity = { name: "Arvo", avatar: null };

const FAIL = "Couldn't save — browser storage is full or blocked.";

type Listener = () => void;

const listeners = new Set<Listener>();

let identity: Identity | null = null;

function readStored(): Identity {
  const storedName = readJSON<string | null>(storageKeys.identity.name, null);
  return {
    name: storedName ?? "Arvo",
    avatar: readJSON<string | null>(storageKeys.identity.avatar, null),
  };
}

function ensureLoaded(): Identity {
  if (!identity) identity = isBrowser() ? readStored() : SERVER_IDENTITY;
  return identity;
}

export function getIdentity(): Identity {
  return ensureLoaded();
}

export function getServerIdentity(): Identity {
  return SERVER_IDENTITY;
}

export function subscribeIdentity(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function setIdentityName(name: string): boolean {
  const current = ensureLoaded();
  if (current.name === name) return true;
  if (!writeJSONStrict(storageKeys.identity.name, name)) return false;
  identity = { ...current, name };
  emit();
  return true;
}

export function setIdentityAvatar(avatar: string | null): boolean {
  const current = ensureLoaded();
  if (!writeJSONStrict(storageKeys.identity.avatar, avatar)) return false;
  identity = { ...current, avatar };
  emit();
  return true;
}

export function useSyncedIdentity(): Identity {
  return useSyncExternalStore(subscribeIdentity, getIdentity, getServerIdentity);
}

export { FAIL as IDENTITY_WRITE_FAILURE };
