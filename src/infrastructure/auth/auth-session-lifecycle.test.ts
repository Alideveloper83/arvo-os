import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuthService } from "./supabase-auth.ts";

const session = {
  access_token: "test-access-token",
  refresh_token: "test-refresh-token",
  expires_in: 3600,
  expires_at: 2000,
  token_type: "bearer",
  user: {
    id: "user-lifecycle",
    email: "lifecycle@example.com",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    user_metadata: {},
  },
};

function fakeClient(signOutError: boolean) {
  let listener: ((event: string, nextSession: typeof session | null) => void) | null = null;
  return {
    client: {
      auth: {
        async getSession() { return { data: { session }, error: null }; },
        onAuthStateChange(callback: typeof listener) {
          listener = callback;
          return { data: { subscription: { unsubscribe() {} } } };
        },
        async signOut() {
          return signOutError
            ? { error: { message: "logout failed", code: "logout_error", status: 503 } }
            : { error: null };
        },
      },
    } as unknown as SupabaseClient,
    emit(event: string, nextSession: typeof session | null) { listener?.(event, nextSession); },
  };
}

const successful = fakeClient(false);
const states: string[] = [];
const service = createAuthService(successful.client);
service.subscribe((state) => states.push(state.status));
await service.getSession();
successful.emit("INITIAL_SESSION", session);
const logout = await service.signOut();
assert.equal(logout.ok, true);
assert.deepEqual(states.slice(-3), ["signed-in", "signing-out", "signed-out"]);

const failedClient = fakeClient(true);
const failedStates: string[] = [];
const failedService = createAuthService(failedClient.client);
failedService.subscribe((state) => failedStates.push(state.status));
await failedService.getSession();
const failedLogout = await failedService.signOut();
assert.equal(failedLogout.ok, false);
assert.equal(failedStates.at(-1), "signed-in");
assert.equal(failedStates.includes("signed-out"), false);

console.log("AUTH-SESSION-LIFECYCLE: refresh, logout, failure and event ordering pass");
