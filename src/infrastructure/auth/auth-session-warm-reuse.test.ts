import assert from "node:assert/strict";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { createAuthService } from "./supabase-auth.ts";

function makeSession(userId: string, expiresAt: number): Session {
  return {
    access_token: `token-${userId}`,
    refresh_token: `refresh-${userId}`,
    expires_in: expiresAt - Math.floor(Date.now() / 1000),
    expires_at: expiresAt,
    token_type: "bearer",
    user: {
      id: userId,
      email: `${userId}@example.test`,
      email_confirmed_at: "2026-01-01T00:00:00.000Z",
      user_metadata: {},
    },
  } as Session;
}

function fixture(initialSession: Session | null) {
  let session = initialSession;
  let listener: ((event: string, nextSession: Session | null) => void) | null = null;
  let getSessionCalls = 0;
  const client = {
    auth: {
      async getSession() {
        getSessionCalls += 1;
        return { data: { session }, error: null };
      },
      onAuthStateChange(callback: (event: string, nextSession: Session | null) => void) {
        listener = callback;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
  } as unknown as SupabaseClient;
  return {
    client,
    get calls() { return getSessionCalls; },
    set session(value: Session | null) { session = value; },
    emit(event: string, value: Session | null) {
      session = value;
      listener?.(event, value);
    },
  };
}

const future = () => Math.floor(Date.now() / 1000) + 3600;
const restored = fixture(makeSession("returning", future()));
const service = createAuthService(restored.client);
const states: string[] = [];
service.subscribe((state) => states.push(state.status));

const first = await service.getSession();
assert.equal(first.ok, true);
assert.equal(restored.calls, 1, "initial restoration reads the Supabase client session");
const stateCountAfterRestore = states.length;
const warm = await service.getSession();
assert.equal(warm.ok, true);
assert.equal(restored.calls, 1, "a valid restored session is reused without another SDK read");
assert.equal(states.length, stateCountAfterRestore, "warm route guards do not emit loading and remount the shell");

restored.emit("TOKEN_REFRESHED", makeSession("returning", Math.floor(Date.now() / 1000) + 30));
restored.session = makeSession("returning", future());
const nearExpiry = await service.getSession();
assert.equal(nearExpiry.ok, true);
assert.equal(restored.calls, 2, "sessions near expiry are re-read so Supabase can refresh them");

restored.emit("SIGNED_OUT", null);
const signedOut = await service.getSession();
assert.equal(signedOut.ok, true);
if (signedOut.ok) assert.equal(signedOut.value, null);
assert.equal(restored.calls, 3, "sign-out invalidates the reusable session snapshot");

let release!: (value: { data: { session: Session | null }; error: null }) => void;
let concurrentCalls = 0;
const concurrentClient = {
  auth: {
    getSession() {
      concurrentCalls += 1;
      return new Promise<{ data: { session: Session | null }; error: null }>((resolve) => { release = resolve; });
    },
    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
  },
} as unknown as SupabaseClient;
const concurrentService = createAuthService(concurrentClient);
const one = concurrentService.getSession();
const two = concurrentService.getSession();
assert.equal(concurrentCalls, 1, "simultaneous first-route guards share one restoration request");
release({ data: { session: makeSession("concurrent", future()) }, error: null });
const [oneResult, twoResult] = await Promise.all([one, two]);
assert.equal(oneResult.ok, true);
assert.equal(twoResult.ok, true);

console.log("AUTH-SESSION-WARM-REUSE: warm guard reuse, expiry refresh, sign-out and in-flight coalescing pass");
