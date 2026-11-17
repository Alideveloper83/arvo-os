import { getSupabaseClient } from "@/infrastructure/auth";
import type {
  AccountProfile,
  AccountProfileCreationInput,
  AccountProfilePatch,
  AccountProfileProvider,
  AccountProfileResult,
  SignupProfileInput,
} from "../types/account-profile.types";

type ProfileRow = {
  id: string;
  full_name: string | null;
  country_name: string | null;
  country_code: string | null;
  signup_provider: string;
  onboarding_status: string;
  age_declared_at: string | null;
  terms_version: string | null;
  privacy_policy_version: string | null;
  legal_accepted_at: string | null;
  deletion_status: string;
  scheduled_deletion_at: string | null;
  created_at: string;
  updated_at: string;
};

const providers = new Set<AccountProfileProvider>(["email", "google", "github", "unknown"]);
const EDITABLE_FIELDS = new Set(["fullName", "countryName", "countryCode"]);
const MAX_NAME_LENGTH = 200;
const MAX_COUNTRY_NAME_LENGTH = 120;

function failure<T>(message: string, code?: string): AccountProfileResult<T> {
  return { ok: false, error: { message, ...(code ? { code } : {}) } };
}

function errorResult<T>(error: unknown): AccountProfileResult<T> {
  return failure(error instanceof Error ? error.message : "Could not access the account profile.");
}

function mapProfile(row: ProfileRow): AccountProfile | null {
  if (!row || typeof row.id !== "string" || typeof row.created_at !== "string" || typeof row.updated_at !== "string") return null;
  const signupProvider = providers.has(row.signup_provider as AccountProfileProvider)
    ? row.signup_provider as AccountProfileProvider
    : "unknown";
  const onboardingStatus = row.onboarding_status === "completed" ? "completed" : "incomplete";
  const deletionStatus = row.deletion_status === "pending" ? "pending" : "active";
  return {
    id: row.id,
    fullName: row.full_name,
    countryName: row.country_name,
    countryCode: row.country_code,
    signupProvider,
    onboardingStatus,
    ageDeclaredAt: row.age_declared_at,
    termsVersion: row.terms_version,
    privacyPolicyVersion: row.privacy_policy_version,
    legalAcceptedAt: row.legal_accepted_at,
    deletionStatus,
    scheduledDeletionAt: row.scheduled_deletion_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function currentUserId(): Promise<AccountProfileResult<string>> {
  try {
    const { data, error } = await getSupabaseClient().auth.getUser();
    if (error) return failure(error.message, error.code);
    if (!data.user?.id) return failure("You must be signed in to access the account profile.", "profile_auth_required");
    return { ok: true, value: data.user.id };
  } catch (error) {
    return errorResult(error);
  }
}

async function readProfileForUser(userId: string): Promise<AccountProfileResult<AccountProfile | null>> {
  try {
    const { data, error } = await getSupabaseClient().from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) return failure(error.message, error.code);
    if (!data) return { ok: true, value: null };
    const profile = mapProfile(data as ProfileRow);
    return profile ? { ok: true, value: profile } : failure("Supabase returned an invalid account profile.", "profile_invalid");
  } catch (error) {
    return errorResult(error);
  }
}

export async function readAccountProfile(): Promise<AccountProfileResult<AccountProfile | null>> {
  const user = await currentUserId();
  if (!user.ok) return user;
  return readProfileForUser(user.value);
}

function validateCreation(input: AccountProfileCreationInput): AccountProfileResult<{ fullName?: string | null }> {
  if (input.fullName === undefined || input.fullName === null) return { ok: true, value: {} };
  const fullName = input.fullName.trim();
  if (!fullName) return failure("Full name cannot be empty.", "profile_invalid_name");
  if (fullName.length > MAX_NAME_LENGTH) return failure("Full name is too long.", "profile_invalid_name");
  return { ok: true, value: { fullName } };
}

export async function ensureAccountProfile(
  input: AccountProfileCreationInput = {},
): Promise<AccountProfileResult<AccountProfile>> {
  const user = await currentUserId();
  if (!user.ok) return user;
  const valid = validateCreation(input);
  if (!valid.ok) return valid;

  try {
    const existing = await readProfileForUser(user.value);
    if (!existing.ok) return existing;
    if (existing.value) return { ok: true, value: existing.value };

    const payload = { id: user.value, ...(valid.value.fullName !== undefined ? { full_name: valid.value.fullName } : {}) };
    const { data, error } = await getSupabaseClient().from("profiles").insert(payload).select("*").single();
    if (!error) {
      const profile = mapProfile(data as ProfileRow);
      return profile ? { ok: true, value: profile } : failure("Supabase returned an invalid account profile.", "profile_invalid");
    }

    // Another tab may have won the insert between our read and insert. Read
    // the row back and preserve it instead of retrying with an overwrite.
    if (error.code === "23505" || error.code === "409") {
      const raced = await readProfileForUser(user.value);
      if (raced.ok && raced.value) return { ok: true, value: raced.value };
      if (!raced.ok) return raced;
    }
    return failure(error.message, error.code);
  } catch (error) {
    return errorResult(error);
  }
}

function validatePatch(patch: AccountProfilePatch): AccountProfileResult<AccountProfilePatch> {
  if (!patch || typeof patch !== "object") return failure("Profile changes are invalid.", "profile_invalid_patch");
  const unknown = Object.keys(patch).filter((key) => !EDITABLE_FIELDS.has(key));
  if (unknown.length) return failure("Only name and country fields can be changed.", "profile_unsupported_field");
  if (!Object.keys(patch).length) return failure("No profile changes were provided.", "profile_empty_patch");

  const next = { ...patch };
  if (next.fullName !== undefined && next.fullName !== null) {
    next.fullName = next.fullName.trim();
    if (!next.fullName || next.fullName.length > MAX_NAME_LENGTH) return failure("Full name is invalid.", "profile_invalid_name");
  }
  const hasCountryName = next.countryName !== undefined;
  const hasCountryCode = next.countryCode !== undefined;
  if (hasCountryName !== hasCountryCode) return failure("Country name and country code must be updated together.", "profile_inconsistent_country");
  if (hasCountryName) {
    const countryName = next.countryName as string | null;
    const countryCode = next.countryCode as string | null;
    if (countryName !== null) {
      next.countryName = countryName.trim();
      if (!next.countryName || next.countryName.length > MAX_COUNTRY_NAME_LENGTH) return failure("Country name is invalid.", "profile_invalid_country");
    }
    if (countryCode !== null) {
      next.countryCode = countryCode.trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(next.countryCode)) return failure("Country code must be a two-letter ISO code.", "profile_invalid_country");
    }
    if ((countryName === null) !== (countryCode === null)) return failure("Country name and country code must be provided together.", "profile_inconsistent_country");
  }
  return { ok: true, value: next };
}

export async function updateAccountProfile(patch: AccountProfilePatch): Promise<AccountProfileResult<AccountProfile>> {
  const user = await currentUserId();
  if (!user.ok) return user;
  const valid = validatePatch(patch);
  if (!valid.ok) return valid;

  try {
    const update = {
      ...(valid.value.fullName !== undefined ? { full_name: valid.value.fullName } : {}),
      ...(valid.value.countryName !== undefined ? { country_name: valid.value.countryName } : {}),
      ...(valid.value.countryCode !== undefined ? { country_code: valid.value.countryCode } : {}),
    };
    const { data, error } = await getSupabaseClient().from("profiles").update(update).eq("id", user.value).select("*").single();
    if (error) return failure(error.message, error.code);
    const profile = mapProfile(data as ProfileRow);
    return profile ? { ok: true, value: profile } : failure("Supabase returned an invalid account profile.", "profile_invalid");
  } catch (error) {
    return errorResult(error);
  }
}

export async function initializeSignupProfile(input: SignupProfileInput): Promise<AccountProfileResult<AccountProfile>> {
  const user = await currentUserId();
  if (!user.ok) return user;
  if (input.fullName !== null && !input.fullName.trim()) {
    return failure("Signup profile details are invalid.", "profile_invalid_signup");
  }
  if (input.ageDeclaredAt !== null && !Number.isFinite(Date.parse(input.ageDeclaredAt))) {
    return failure("Signup consent timestamps are invalid.", "profile_invalid_consent");
  }
  if (!input.termsVersion.trim() || !input.privacyPolicyVersion.trim()) return failure("Signup legal versions are required.", "profile_invalid_consent");
  try {
    const { data, error } = await getSupabaseClient().rpc("initialize_signup_profile", {
      p_full_name: input.fullName?.trim() ?? null,
      p_country_name: null,
      p_country_code: null,
      p_signup_provider: input.signupProvider,
      p_age_declared_at: input.ageDeclaredAt,
      p_terms_version: input.termsVersion.trim(),
      p_privacy_policy_version: input.privacyPolicyVersion.trim(),
      p_legal_accepted_at: input.legalAcceptedAt,
    });
    if (error) return failure(error.message, error.code);
    const profile = mapProfile(data as ProfileRow);
    return profile ? { ok: true, value: profile } : failure("Supabase returned an invalid account profile.", "profile_invalid");
  } catch (error) {
    return errorResult(error);
  }
}

export async function completeAccountOnboarding(): Promise<AccountProfileResult<AccountProfile>> {
  const user = await currentUserId();
  if (!user.ok) return user;
  try {
    const { data, error } = await getSupabaseClient().rpc("complete_account_onboarding");
    if (error) return failure(error.message, error.code);
    const profile = mapProfile(data as ProfileRow);
    return profile ? { ok: true, value: profile } : failure("Supabase returned an invalid account profile.", "profile_invalid");
  } catch (error) {
    return errorResult(error);
  }
}
