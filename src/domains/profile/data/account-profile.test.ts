import assert from "node:assert/strict";
import { setSupabaseClientForTests } from "@/infrastructure/auth";
import { ensureAccountProfile, initializeSignupProfile, readAccountProfile, updateAccountProfile } from "./account-profile";
import type { SignupProfileInput } from "../types/account-profile.types";

type Row = Record<string, unknown>;

const rows = new Map<string, Row>();
let currentUser: string | null = "user-a";
let duplicateNextInsert = false;
let signupRpcInput: Record<string, unknown> | null = null;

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
  const builder = {
    select: () => builder,
    eq: () => builder,
    maybeSingle: async () => ({ data: rows.get(currentUser ?? "") ?? null, error: null }),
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
      const row = rows.get(currentUser ?? "");
      return row ? { data: row, error: null } : { data: null, error: { message: "missing", code: "PGRST116" } };
    },
  };
  return builder;
}

const fakeClient = {
  auth: {
    getUser: async () => ({ data: { user: currentUser ? { id: currentUser } : null }, error: null }),
  },
  from: (_table: string) => ({
    select: () => query("read"),
    insert: (value: Row) => query("insert", value),
    update: (value: Row) => {
      const builder = query("update", value);
      const originalSingle = builder.single;
      builder.single = async () => {
        const result = await originalSingle();
        if (result.error) return result;
        const next = { ...rows.get(currentUser ?? ""), ...value };
        rows.set(currentUser ?? "", next);
        return { data: next, error: null };
      };
      return builder;
    },
  }),
  rpc: async (name: string, input: Record<string, unknown>) => {
    if (name !== "initialize_signup_profile") return { data: null, error: { message: "unexpected rpc" } };
    if (!currentUser) return { data: null, error: { message: "unauthenticated" } };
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

currentUser = "user-a";
const created = await ensureAccountProfile({ fullName: "  Alice Example  " });
assert.equal(created.ok, true);
if (created.ok) assert.equal(created.value.fullName, "Alice Example");

const repeated = await ensureAccountProfile({ fullName: "Replacement Name" });
assert.equal(repeated.ok, true);
if (repeated.ok) assert.equal(repeated.value.fullName, "Alice Example", "repeated initialization preserves existing data");

const updated = await updateAccountProfile({ fullName: "Alice Updated" });
assert.equal(updated.ok, true);

currentUser = "user-d";
const initialized = await initializeSignupProfile({ ...validSignupInput, fullName: "  Dana Person  " });
assert.equal(initialized.ok, true, "a valid signup name is accepted");
assert.equal((signupRpcInput as Record<string, unknown> | null)?.["p_full_name"], "Dana Person", "signup names are trimmed before the RPC");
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

currentUser = "user-b";
const other = await readAccountProfile();
assert.equal(other.ok, true);
if (other.ok) assert.equal(other.value, null, "profile reads are scoped to the current session");
const otherCreated = await ensureAccountProfile({ fullName: "Bob Example" });
assert.equal(otherCreated.ok, true);
currentUser = "user-c";
duplicateNextInsert = true;
const raced = await ensureAccountProfile();
assert.equal(raced.ok, true, "duplicate initialization reads back the winner");
if (raced.ok) assert.equal(raced.value.fullName, "Winner From Another Tab");

setSupabaseClientForTests(null);
console.log("ACCOUNT-PROFILE: auth scoping, validation, preservation and race handling pass");
