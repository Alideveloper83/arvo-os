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
    id: "user-refresh",
    email: "refresh@example.com",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    user_metadata: {},
  },
};

type AuthListener = (event: string, nextSession: typeof session | null) => void;
let listener: AuthListener | null = null;
const client = {
  auth: {
    async getSession() {
      return { data: { session }, error: null };
    },
    onAuthStateChange(callback: typeof listener) {
      listener = callback;
      return { data: { subscription: { unsubscribe() {} } } };
    },
  },
} as unknown as SupabaseClient;

const restored = createAuthService(client);
const states: string[] = [];
restored.subscribe((state) => states.push(state.status));
const restoredResult = await restored.getSession();
assert.equal(restoredResult.ok, true);
if (restoredResult.ok) assert.equal(restoredResult.value?.identity.id, "user-refresh");
assert.equal(states.at(-1), "signed-in");

let resolvePending!: (value: { data: { session: typeof session | null }; error: null }) => void;
const pendingClient = {
  auth: {
    getSession: () => new Promise<{ data: { session: typeof session | null }; error: null }>((resolve) => {
      resolvePending = resolve;
    }),
    onAuthStateChange(callback: typeof listener) {
      listener = callback;
      return { data: { subscription: { unsubscribe() {} } } };
    },
  },
} as unknown as SupabaseClient;

const raceSafe = createAuthService(pendingClient);
raceSafe.subscribe(() => {});
const pendingResult = raceSafe.getSession();
const currentListener = listener as unknown as AuthListener;
currentListener("SIGNED_IN", session);
resolvePending({ data: { session: null }, error: null });
const raceResult = await pendingResult;
assert.equal(raceResult.ok, true);
if (raceResult.ok) assert.equal(raceResult.value?.identity.id, "user-refresh");

console.log("AUTH-SESSION-RESTORATION: valid restore and stale initialization race pass");
