import assert from "node:assert/strict";
import { createSignupIntent, readSignupIntent, validateSignupIntent, writeSignupIntent } from "./signup-intent";

const now = Date.parse("2026-11-15T12:00:00.000Z");
const input = {
  method: "google" as const,
  fullName: null,
  termsVersion: "2026-01",
  privacyVersion: "2026-01",
  acceptedAt: new Date(now).toISOString(),
};

const created = createSignupIntent(input, now);
assert.equal(created.ok, true, "valid intent is accepted");
if (created.ok) {
  assert.equal(validateSignupIntent(created.value, now).ok, true, "created intent validates");
  assert.equal(validateSignupIntent({ ...created.value, termsVersion: "" }, now).ok, false, "terms version is required");
  assert.equal(validateSignupIntent({ ...created.value, expiresAt: new Date(now - 1).toISOString() }, now).ok, false, "expired intent is rejected");
}

const storage = new Map<string, string>();
(globalThis as typeof globalThis & { window: Window }).window = {
  sessionStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
    removeItem: (key: string) => { storage.delete(key); },
  } as Storage,
} as unknown as Window & typeof globalThis;
if (created.ok) {
  const liveIntent = createSignupIntent({ ...input, acceptedAt: new Date(Date.now()).toISOString() }, Date.now());
  assert.equal(liveIntent.ok, true);
  if (liveIntent.ok) {
    assert.equal(writeSignupIntent(liveIntent.value).ok, true, "intent is stored in session scope");
    assert.equal(readSignupIntent(Date.now()).ok, true, "stored intent is restored");
  }
}

console.log("SIGNUP-INTENT: contract, expiry, consent and session persistence pass");
