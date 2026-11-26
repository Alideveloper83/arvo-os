import assert from "node:assert/strict";
import { createAuthService } from "./supabase-auth.ts";
import type { SupabaseClient } from "@supabase/supabase-js";

const providerSession = {
  access_token: "not exposed by the service",
  refresh_token: "not exposed by the service",
  expires_in: 3600,
  expires_at: 2000,
  token_type: "bearer",
  user: {
    id: "user-1",
    email: "person@example.com",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    user_metadata: { display_name: "Person" },
  },
};

let mode: "ok" | "failure" = "ok";
let unsubscribeCount = 0;
let localSignOutScope: unknown = null;
let authListener: ((event: string, session: typeof providerSession | null) => void) | null = null;

const fakeClient = {
  auth: {
    async getSession() { return mode === "failure" ? { data: { session: null }, error: { message: "session unavailable", code: "session_error", status: 503 } } : { data: { session: null }, error: null }; },
    onAuthStateChange(callback: (event: string, session: typeof providerSession | null) => void) {
      authListener = callback;
      return { data: { subscription: { unsubscribe: () => { unsubscribeCount++; } } } };
    },
    async signInWithPassword() { return mode === "failure" ? { data: { session: null }, error: { message: "invalid credentials", code: "invalid_credentials", status: 400 } } : { data: { session: providerSession }, error: null }; },
    async signUp() { return mode === "failure" ? { data: { session: null, user: null }, error: { message: "signup failed", code: "signup_error", status: 400 } } : { data: { session: null, user: { ...providerSession.user, identities: [{ id: "identity-1" }] } }, error: null }; },
    async signOut(options?: unknown) { localSignOutScope = options; return mode === "failure" ? { error: { message: "signout failed", code: "signout_error", status: 500 } } : { error: null }; },
    async signInWithOAuth() { return mode === "failure" ? { error: { message: "oauth failed", code: "oauth_error", status: 400 } } : { error: null }; },
    async resetPasswordForEmail() { return mode === "failure" ? { error: { message: "reset failed", code: "reset_error", status: 400 } } : { error: null }; },
    async resend() { return mode === "failure" ? { error: { message: "resend failed", code: "resend_error", status: 400 } } : { error: null }; },
    async updateUser() { return mode === "failure" ? { data: { user: null }, error: { message: "password update failed", code: "password_update_error", status: 400 } } : { data: { user: providerSession.user }, error: null }; },
    async refreshSession() { return mode === "failure" ? { data: { session: null }, error: { message: "refresh failed", code: "refresh_error", status: 401 } } : { data: { session: providerSession }, error: null }; },
  },
} as unknown as SupabaseClient;

const service = createAuthService(fakeClient);
const initial = await service.getSession();
assert.equal(initial.ok, true);
if (initial.ok) assert.equal(initial.value, null);

const states: string[] = [];
const unsubscribe = service.subscribe((state) => states.push(state.status));
assert.deepEqual(states, ["signed-out"]);
const listener = authListener as ((event: string, session: typeof providerSession | null) => void) | null;
assert.ok(listener);
listener("SIGNED_IN", providerSession);
assert.equal(states.at(-1), "signed-in");
listener("PASSWORD_RECOVERY", providerSession);
assert.equal(service.isPasswordRecoverySession(), true);
const updatedPassword = await service.updatePassword("new-password");
assert.equal(updatedPassword.ok, true);
assert.equal(service.isPasswordRecoverySession(), false);
const localSignOut = await service.signOutLocal();
assert.equal(localSignOut.ok, true);
assert.deepEqual(localSignOutScope, { scope: "local" });
unsubscribe();
assert.equal(unsubscribeCount, 1);

const signedIn = await service.signIn("person@example.com", "password");
assert.equal(signedIn.ok, true);
if (signedIn.ok) {
  assert.equal(signedIn.value?.identity.id, "user-1");
  assert.equal(signedIn.value?.identity.emailVerified, true);
  assert.equal(signedIn.value?.identity.displayName, "Person");
  assert.equal("accessToken" in (signedIn.value ?? {}), false);
}
const signup = await service.signUp("new@example.com", "password", "New Person");
assert.equal(signup.ok, true);
if (signup.ok) assert.equal(signup.value.userCreated, true, "a provider user with an identity is treated as a new signup");

mode = "failure";
for (const operation of [
  service.signIn("person@example.com", "bad"),
  service.signUp("person@example.com", "bad"),
  service.signOut(),
  service.signInWithOAuth("github"),
  service.requestPasswordReset("person@example.com"),
  service.resendVerification("person@example.com"),
  service.updatePassword("new-password"),
  service.refreshSession(),
]) {
  const result = await operation;
  assert.equal(result.ok, false);
}

console.log("SUPABASE-AUTH: session, identity, subscription and provider-error cases pass");
