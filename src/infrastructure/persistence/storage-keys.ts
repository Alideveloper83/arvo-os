/**
 * Single source of truth for every localStorage key used by Arvo.
 * Namespaced to avoid collisions with other apps on the same origin.
 */
export const STORAGE_NAMESPACE = "arvo";

export const storageKeys = {
  auth: "arvo.auth",
  onboarding: "arvo.onboarding",
} as const;

/** Build a namespaced key for `usePersistedState`. */
export const key = (...parts: string[]) => [STORAGE_NAMESPACE, ...parts].join(":");
