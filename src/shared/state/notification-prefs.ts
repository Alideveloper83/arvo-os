import { useSyncExternalStore } from "react";
import { isBrowser, readJSON, storageKeys, writeJSONStrict } from "@/infrastructure/persistence";

/**
 * User notification preferences — owned by Settings, read by the
 * Notifications feed surfaces. Persisted at the single key
 * `arvo:settings:notifications`; this module is the one live view of it so a
 * change made on the Settings page is immediately reflected in the bell,
 * drawer and /notifications without a reload.
 *
 * Deliberately separate from the notifications feed store
 * (`arvo:notifications`): preferences decide *which kinds are shown*, the
 * feed store owns the items and their read/removed state. Nothing is merged.
 */

export interface NotificationPrefs {
  system: boolean;
  project: boolean;
  tasks: boolean;
  deploys: boolean;
  ai: boolean;
  digest: boolean;
}

export const NOTIFICATION_PREF_DEFAULTS: NotificationPrefs = {
  system: true,
  project: true,
  tasks: true,
  deploys: true,
  ai: true,
  digest: false,
};

/** Maps a feed item kind to the preference that gates it. */
const KIND_TO_PREF: Record<string, keyof NotificationPrefs> = {
  system: "system",
  project: "project",
  task: "tasks",
  deploy: "deploys",
  ai: "ai",
};

export function isKindVisible(prefs: NotificationPrefs, kind: string): boolean {
  const key = KIND_TO_PREF[kind];
  return key ? prefs[key] !== false : true;
}

type Listener = () => void;

const listeners = new Set<Listener>();

function normalize(raw: unknown): NotificationPrefs {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...NOTIFICATION_PREF_DEFAULTS };
  for (const k of Object.keys(out) as (keyof NotificationPrefs)[]) {
    if (typeof obj[k] === "boolean") out[k] = obj[k] as boolean;
  }
  return out;
}

let prefs: NotificationPrefs = NOTIFICATION_PREF_DEFAULTS;
let loaded = false;

function ensureLoaded(): void {
  if (loaded || !isBrowser()) return;
  prefs = normalize(readJSON<unknown>(storageKeys.settings.notifications, NOTIFICATION_PREF_DEFAULTS));
  loaded = true;
}

ensureLoaded();

export function getPrefs(): NotificationPrefs {
  ensureLoaded();
  return prefs;
}

export function subscribePrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Write-first: memory (and every subscriber) only moves if the write landed. */
export function setPref(key: keyof NotificationPrefs, value: boolean): boolean {
  ensureLoaded();
  const next = normalize({ ...prefs, [key]: value });
  if (!writeJSONStrict(storageKeys.settings.notifications, next)) return false;
  prefs = next;
  listeners.forEach((listener) => listener());
  return true;
}

export function useNotificationPrefs(): NotificationPrefs {
  return useSyncExternalStore(subscribePrefs, getPrefs, () => NOTIFICATION_PREF_DEFAULTS);
}
