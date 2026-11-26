import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const original = readFileSync("supabase/migrations/20261114000100_create_profiles.sql", "utf8");
const hardening = readFileSync("supabase/migrations/20261115000100_harden_profiles_client_permissions.sql", "utf8");
const finalHardening = readFileSync("supabase/migrations/20261115000200_finalize_profiles_client_permissions.sql", "utf8");
const signupInitialization = readFileSync("supabase/migrations/20261115000300_initialize_signup_profile.sql", "utf8");
const signupContract = readFileSync("supabase/migrations/20261115000400_align_signup_profile_contract.sql", "utf8");

assert.match(original, /create table if not exists public\.profiles/);
assert.match(original, /id uuid primary key references auth\.users \(id\) on delete cascade/);
assert.match(original, /alter table public\.profiles enable row level security/);
assert.match(original, /auth\.uid\(\) = id/);
assert.match(original, /on public\.profiles for select/);
assert.match(original, /on public\.profiles for insert/);
assert.match(original, /on public\.profiles for update/);
assert.doesNotMatch(original, /create policy[^\n]+for delete/i);

assert.match(hardening, /revoke all on table public\.profiles from anon/);
assert.match(hardening, /revoke all on table public\.profiles from authenticated/);
assert.match(hardening, /grant select on table public\.profiles to authenticated/);
assert.match(hardening, /grant insert \(id, full_name, country_name, country_code\)/);
assert.match(hardening, /grant update \(full_name, country_name, country_code\)/);
assert.doesNotMatch(hardening, /grant delete/i);
assert.doesNotMatch(hardening, /signup_provider|onboarding_status|deletion_status|scheduled_deletion_at/);

assert.match(finalHardening, /revoke all privileges on table public\.profiles from public/);
assert.match(finalHardening, /revoke all privileges on table public\.profiles from anon/);
assert.match(finalHardening, /revoke all privileges on table public\.profiles from authenticated/);
assert.match(finalHardening, /grant select on table public\.profiles to authenticated/);
assert.match(finalHardening, /grant insert \(id, full_name, country_name, country_code\)/);
assert.match(finalHardening, /grant update \(full_name, country_name, country_code\)/);
assert.doesNotMatch(finalHardening, /grant\s+update\s+on\s+table/i);
assert.doesNotMatch(finalHardening, /grant\s+delete/i);
assert.doesNotMatch(finalHardening, /signup_provider|onboarding_status|age_declared_at|terms_version|privacy_policy_version|legal_accepted_at|deletion_status|scheduled_deletion_at/);

assert.match(signupInitialization, /security definer/);
assert.match(signupInitialization, /auth\.uid\(\)/);
assert.match(signupInitialization, /on conflict \(id\) do nothing/);
assert.match(signupInitialization, /revoke all privileges on function/);
assert.match(signupInitialization, /grant execute on function .* to authenticated/);
assert.doesNotMatch(signupInitialization, /grant .* to anon/);
assert.match(signupInitialization, /create or replace function public\.complete_account_onboarding/);
assert.match(signupInitialization, /onboarding_status = 'completed'/);
assert.match(signupContract, /p_full_name text/);
assert.match(signupContract, /p_signup_provider text/);
assert.match(signupContract, /p_terms_version text/);
assert.match(signupContract, /p_privacy_policy_version text/);
assert.match(signupContract, /p_legal_accepted_at timestamptz/);
assert.doesNotMatch(signupContract, /p_country_name|p_country_code|p_age_declared_at/);
assert.match(signupContract, /grant execute on function public\.initialize_signup_profile\(text, text, text, text, timestamptz\) to authenticated/);
assert.match(signupContract, /grant execute on function public\.complete_account_onboarding\(\) to authenticated/);

console.log("ACCOUNT-PROFILE-SCHEMA: ownership, RLS and restricted browser grants pass");
