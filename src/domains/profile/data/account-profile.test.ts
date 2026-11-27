import assert from "node:assert/strict";
import { setSupabaseClientForTests } from "@/infrastructure/auth/supabase-client.ts";
import { nextAccountRuntimeGeneration } from "@/infrastructure/auth/account-generation.ts";
import { completeAccountOnboarding, ensureAccountProfile, initializeSignupProfile, readAccountProfile, updateAccountProfile } from "./account-profile";
import { postAuthDestination } from "./post-auth-destination";
import type { SignupProfileInput } from "../types/account-profile.types";

type Row = Record<string, unknown>;

const rows = new Map<string, Row>();
let currentUser: string | null = "user-a";
let duplicateNextInsert = false;
let signupRpcInput: Record<string, unknown> | null = null;
let getUserCalls = 0;
let profileReadCalls = 0;
let failNextProfileRead = false;
let authFailure = false;
let delayedProfileRead: { userId: string; release: () => void } | null = null;

function profileRow(id: string, patch: Row = {}): Row {
  return {
    id,
    full_name: null,
    country_name: null,
    country_code: null,
    signup_provider: "email",
    onboarding_status: "incomplete",
    age_declared_at: null,
    terms_version: null,
    privacy_policy_version: null,
    legal_accepted_at: null,
    deletion_status: "active",
    scheduled_deletion_at: null,
    created_at: "2026-11-15T00:00:00.000Z",
    updated_at: "2026-11-15T00:00:00.000Z",
    ...patch,
  };
}

function query(kind: "read" | "insert" | "update", value?: Row) {
  let userId = currentUser ?? "";
  const builder = {
    select: () => builder,
    eq: (_field: string, id: string) => { userId = id; return builder; },
    maybeSingle: async () => {
      profileReadCalls += 1;
      if (failNextProfileRead) {
        failNextProfileRead = false;
        return { data: null, error: { message: "temporary profile failure", code: "temporary" } };
      }
      if (delayedProfileRead?.userId === userId) await new Promise<void>((resolve) => { delayedProfileRead!.release = resolve; });
      return { data: rows.get(userId) ?? null, error: null };
    },
    single: async () => {
      if (kind === "insert") {
        const id = String(value?.id);
        if (duplicateNextInsert) {
          duplicateNextInsert = false;
          rows.set(id, profileRow(id, { full_name: "Winner From Another Tab" }));
          return { data: null, error: { message: "duplicate", code: "23505" } };
        }
        if (rows.has(id)) {
          return { data: null, error: { message: "duplicate", code: "23505" } };
        }
        const row = profileRow(id, value);
        rows.set(id, row);
        return { data: row, error: null };
      }
      const row = rows.get(userId);
      if (!row) return { data: null, error: { message: "missing", code: "PGRST116" } };
      if (kind === "update") {
        const next = { ...row, ...value };
        rows.set(userId, next);
        return { data: next, error: null };
      }
      return { data: row, error: null };
    },
  };
  return builder;
}

const fakeClient = {
  auth: {
    getUser: async () => {
      getUserCalls += 1;
      return {
        data: { user: currentUser ? { id: currentUser } : null },
        error: authFailure ? { message: "session expired", code: "session_expired" } : null,
      };
    },
  },
  from: (_table: string) => ({
    select: () => query("read"),
    insert: (value: Row) => query("insert", value),
    update: (value: Row) => query("update", value),
  }),
  rpc: async (name: string, input: Record<string, unknown>) => {
    if (!currentUser) return { data: null, error: { message: "unauthenticated" } };
    if (name === "complete_account_onboarding") {
      const existing = rows.get(currentUser);
      if (!existing) return { data: null, error: { message: "missing profile" } };
      const completed = { ...existing, onboarding_status: "completed" };
      rows.set(currentUser, completed);
      return { data: completed, error: null };
    }
    if (name !== "initialize_signup_profile") return { data: null, error: { message: "unexpected rpc" } };
    signupRpcInput = input;
    const existing = rows.get(currentUser);
    if (existing) return { data: existing, error: null };
    const row = profileRow(currentUser, {
      full_name: input.p_full_name,
      signup_provider: input.p_signup_provider,
      terms_version: input.p_terms_version,
      privacy_policy_version: input.p_privacy_policy_version,
      legal_accepted_at: input.p_legal_accepted_at,
    });
    rows.set(currentUser, row);
    return { data: row, error: null };
  },
} as never;

const validSignupInput: SignupProfileInput = {
  fullName: "Valid Name",
  signupProvider: "email",
  termsVersion: "2026-01",
  privacyPolicyVersion: "2026-01",
  legalAcceptedAt: "2026-11-15T00:00:00.000Z",
};
// @ts-expect-error Signup profile names cannot be nullable.
const nullableSignupInput: SignupProfileInput = { ...validSignupInput, fullName: null };
void nullableSignupInput;

setSupabaseClientForTests(fakeClient);

currentUser = null;
assert.equal((await readAccountProfile()).ok, false, "unauthenticated read is rejected");
assert.equal((await ensureAccountProfile()).ok, false, "unauthenticated creation is rejected");
assert.equal((await updateAccountProfile({ fullName: "Nope" })).ok, false, "unauthenticated update is rejected");

nextAccountRuntimeGeneration();
currentUser = "user-a";
const userACallsBefore = getUserCalls;
const userAReadsBefore = profileReadCalls;
const created = await ensureAccountProfile({ fullName: "  Alice Example  " });
assert.equal(created.ok, true);
if (created.ok) assert.equal(created.value.fullName, "Alice Example");

const repeated = await ensureAccountProfile({ fullName: "Replacement Name" });
assert.equal(repeated.ok, true);
if (repeated.ok) assert.equal(repeated.value.fullName, "Alice Example", "repeated initialization preserves existing data");
assert.equal(getUserCalls, userACallsBefore + 1, "identity is validated once for the account generation");
assert.equal(profileReadCalls, userAReadsBefore + 1, "a successfully resolved profile is reused");

const readsBeforeUpdate = profileReadCalls;
const updated = await updateAccountProfile({ fullName: "Alice Updated" });
assert.equal(updated.ok, true);
const refreshed = await readAccountProfile();
assert.equal(refreshed.ok, true);
if (refreshed.ok) assert.equal(refreshed.value?.fullName, "Alice Updated", "profile updates refresh the session cache");
assert.equal(profileReadCalls, readsBeforeUpdate, "updated profile is served from the refreshed cache");

nextAccountRuntimeGeneration();
currentUser = "user-d";
const initialized = await initializeSignupProfile({ ...validSignupInput, fullName: "  Dana Person  " });
assert.equal(initialized.ok, true, "a valid signup name is accepted");
assert.equal((signupRpcInput as Record<string, unknown> | null)?.["p_full_name"], "Dana Person", "signup names are trimmed before the RPC");
assert.equal(await postAuthDestination("/projects", "Dana Person"), "/onboarding/welcome", "incomplete profiles keep the onboarding redirect");
const onboardingCompleted = await completeAccountOnboarding();
assert.equal(onboardingCompleted.ok, true);
assert.equal(await postAuthDestination("/projects"), "/projects", "completed onboarding preserves the safe requested destination");
assert.equal((await initializeSignupProfile({ ...validSignupInput, fullName: "" })).ok, false, "empty signup names are rejected");
assert.equal((await initializeSignupProfile({ ...validSignupInput, fullName: "   " })).ok, false, "whitespace-only signup names are rejected");
assert.equal(
  (await initializeSignupProfile({ ...validSignupInput, fullName: null } as never)).ok,
  false,
  "runtime-corrupt nullable signup names are rejected",
);
const initializedAgain = await initializeSignupProfile({ ...validSignupInput, fullName: "Replacement Name" });
assert.equal(initializedAgain.ok, true, "repeated signup initialization is idempotent");
if (initializedAgain.ok) assert.equal(initializedAgain.value.fullName, "Dana Person", "existing signup profile data is preserved");

assert.equal((await updateAccountProfile({})).ok, false, "empty patch is rejected");
assert.equal((await updateAccountProfile({ countryCode: "GB" })).ok, false, "country pair cannot be partial");
assert.equal((await updateAccountProfile({ countryName: "United Kingdom", countryCode: "gbr" })).ok, false, "invalid country code is rejected");
assert.equal((await updateAccountProfile({ countryName: "United Kingdom", countryCode: "GB" })).ok, true);

const unsupported = await updateAccountProfile({ deletionStatus: "pending" } as never);
assert.equal(unsupported.ok, false, "lifecycle fields are rejected by the repository contract");

nextAccountRuntimeGeneration();
currentUser = "user-b";
const other = await readAccountProfile();
assert.equal(other.ok, true);
if (other.ok) assert.equal(other.value, null, "profile reads are scoped to the current session");
const otherCreated = await ensureAccountProfile({ fullName: "Bob Example" });
assert.equal(otherCreated.ok, true);
nextAccountRuntimeGeneration();
currentUser = "user-c";
duplicateNextInsert = true;
const raced = await ensureAccountProfile();
assert.equal(raced.ok, true, "duplicate initialization reads back the winner");
if (raced.ok) assert.equal(raced.value.fullName, "Winner From Another Tab");

nextAccountRuntimeGeneration();
currentUser = "user-e";
rows.set("user-e", profileRow("user-e", { full_name: "Cached Person", onboarding_status: "completed" }));
const readsBeforeConcurrent = profileReadCalls;
const [concurrentOne, concurrentTwo] = await Promise.all([readAccountProfile(), readAccountProfile()]);
assert.equal(concurrentOne.ok, true);
assert.equal(concurrentTwo.ok, true);
assert.equal(profileReadCalls, readsBeforeConcurrent + 1, "concurrent profile reads share one request");
const readsBeforeReuse = profileReadCalls;
await readAccountProfile();
assert.equal(profileReadCalls, readsBeforeReuse, "profile is reused across protected-route reads");

nextAccountRuntimeGeneration();
currentUser = null;
assert.equal((await readAccountProfile()).ok, false, "sign-out invalidates the validated identity and profile");
nextAccountRuntimeGeneration();
authFailure = true;
assert.equal((await readAccountProfile()).ok, false, "expired or invalid sessions fail closed");
authFailure = false;
currentUser = "user-e";
assert.equal((await readAccountProfile()).ok, true);
assert.equal(getUserCalls, 11, "new account generations require fresh Supabase identity validation");

nextAccountRuntimeGeneration();
currentUser = "user-f";
rows.set("user-f", profileRow("user-f", { onboarding_status: "completed" }));
failNextProfileRead = true;
assert.equal((await readAccountProfile()).ok, false, "failed profile reads are not cached");
assert.equal((await readAccountProfile()).ok, true, "a failed profile read can be retried");

nextAccountRuntimeGeneration();
currentUser = "user-g";
rows.set("user-g", profileRow("user-g", { full_name: "Old Account" }));
let releaseOldRead!: () => void;
delayedProfileRead = { userId: "user-g", release: () => {} };
const staleRead = readAccountProfile();
await new Promise<void>((resolve) => setTimeout(resolve, 0));
nextAccountRuntimeGeneration();
currentUser = "user-h";
rows.set("user-h", profileRow("user-h", { full_name: "New Account" }));
const newRead = await readAccountProfile();
assert.equal(newRead.ok, true);
releaseOldRead = () => delayedProfileRead?.release();
releaseOldRead();
assert.equal((await staleRead).ok, false, "stale account responses cannot update the new account state");
const currentProfile = await readAccountProfile();
assert.equal(currentProfile.ok, true);
if (currentProfile.ok) assert.equal(currentProfile.value?.id, "user-h");

setSupabaseClientForTests(null);
console.log("ACCOUNT-PROFILE: auth scoping, validation, preservation and race handling pass");
