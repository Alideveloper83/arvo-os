import assert from "node:assert/strict";
import { createSignupIntent, readSignupIntent, validateSignupIntent, writeSignupIntent } from "./signup-intent";

const now = Date.parse("2026-11-15T12:00:00.000Z");
const input = {
  method: "google" as const,
  fullName: "  Alice Example  ",
  termsVersion: "2026-01",
  privacyVersion: "2026-01",
  acceptedAt: new Date(now).toISOString(),
};

const created = createSignupIntent(input, now);
assert.equal(created.ok, true, "valid intent is accepted");
if (created.ok) {
  assert.equal(created.value.fullName, "Alice Example", "valid names are normalized");
  assert.equal(validateSignupIntent(created.value, now).ok, true, "created intent validates");
  assert.equal(validateSignupIntent({ ...created.value, termsVersion: "" }, now).ok, false, "terms version is required");
  assert.equal(validateSignupIntent({ ...created.value, expiresAt: new Date(now - 1).toISOString() }, now).ok, false, "expired intent is rejected");
  for (const fullName of [undefined, null, "", "   "]) {
    assert.equal(validateSignupIntent({ ...created.value, method: "email", fullName }, now).ok, false, `invalid email signup full name is rejected: ${String(fullName)}`);
  }
  assert.equal(validateSignupIntent({ ...created.value, method: "linkedin" }, now).ok, false, "invalid provider is rejected");
}
const github = createSignupIntent({ ...input, method: "github", fullName: "GitHub Person" }, now);
assert.equal(github.ok, true, "valid GitHub intent is accepted");
assert.equal(createSignupIntent({ method: "google", termsVersion: "2026-01", privacyVersion: "2026-01" }, now).ok, true, "OAuth signup does not require a manually entered name");
assert.equal(createSignupIntent({ method: "github", termsVersion: "2026-01", privacyVersion: "2026-01" }, now).ok, true, "GitHub signup does not require a manually entered name");
assert.equal(createSignupIntent({ method: "email", fullName: null, termsVersion: "2026-01", privacyVersion: "2026-01" }, now).ok, false, "email signup still requires a name");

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
