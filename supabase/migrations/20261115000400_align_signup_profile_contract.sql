-- D4-C2: align the browser signup RPC with the current signup flow.
-- Country and age columns remain in public.profiles for future account settings
-- and existing data compatibility, but are not collected or written by signup.
-- This migration is forward-only: the prior RPC signature is removed before the
-- replacement is created so PostgREST exposes one unambiguous function.

drop function if exists public.initialize_signup_profile(
  text, text, text, text, timestamptz, text, text, timestamptz
);

create or replace function public.initialize_signup_profile(
  p_full_name text,
  p_signup_provider text,
  p_terms_version text,
  p_privacy_policy_version text,
  p_legal_accepted_at timestamptz
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required';
  end if;
  if p_signup_provider not in ('email', 'google', 'github') then
    raise exception 'Unsupported signup provider';
  end if;
  p_full_name := nullif(trim(p_full_name), '');
  if p_full_name is null or length(p_full_name) > 200 then
    raise exception 'Full name is invalid';
  end if;
  if p_legal_accepted_at is null
     or p_legal_accepted_at > timezone('utc', now()) + interval '1 minute'
     or p_legal_accepted_at < timezone('utc', now()) - interval '15 minutes' then
    raise exception 'Signup consent timestamp is invalid';
  end if;
  if p_terms_version is null or length(trim(p_terms_version)) = 0
     or p_privacy_policy_version is null or length(trim(p_privacy_policy_version)) = 0 then
    raise exception 'Legal document versions are required';
  end if;

  insert into public.profiles (
    id, full_name, signup_provider, terms_version,
    privacy_policy_version, legal_accepted_at
  ) values (
    auth.uid(), p_full_name, p_signup_provider, trim(p_terms_version),
    trim(p_privacy_policy_version), p_legal_accepted_at
  )
  on conflict (id) do nothing
  returning * into profile_row;

  if profile_row.id is null then
    select * into profile_row from public.profiles where id = auth.uid();
  end if;
  return profile_row;
end;
$$;

revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz) from public;
revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz) from anon;
revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz) from authenticated;
grant execute on function public.initialize_signup_profile(text, text, text, text, timestamptz) to authenticated;

-- Re-assert the completion RPC's browser permission in the same forward
-- migration so a stale schema cache or earlier privilege state cannot leave
-- onboarding completion unavailable after the contract cutover.
revoke all privileges on function public.complete_account_onboarding() from public;
revoke all privileges on function public.complete_account_onboarding() from anon;
revoke all privileges on function public.complete_account_onboarding() from authenticated;
grant execute on function public.complete_account_onboarding() to authenticated;

notify pgrst, 'reload schema';
