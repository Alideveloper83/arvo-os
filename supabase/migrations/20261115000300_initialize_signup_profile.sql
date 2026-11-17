-- D4-C1.2: trusted, idempotent profile initialization for signup consent.
-- Direct browser table grants remain limited to non-lifecycle fields. This
-- function is the only browser-callable path for initial consent metadata.

create or replace function public.initialize_signup_profile(
  p_full_name text,
  p_country_name text,
  p_country_code text,
  p_signup_provider text,
  p_age_declared_at timestamptz,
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
  p_full_name := coalesce(nullif(trim(p_full_name), ''), nullif(trim(coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name', '')), ''));
  if p_full_name is null or length(trim(p_full_name)) = 0 or length(trim(p_full_name)) > 200 then
    raise exception 'Full name is invalid';
  end if;
  if (p_country_name is null) <> (p_country_code is null) then
    raise exception 'Country name and code must be provided together';
  end if;
  if p_country_name is not null and (length(trim(p_country_name)) = 0 or length(trim(p_country_name)) > 120) then
    raise exception 'Country name is invalid';
  end if;
  if p_country_code is not null and p_country_code !~ '^[A-Z]{2}$' then
    raise exception 'Country code is invalid';
  end if;
  if p_legal_accepted_at is null
     or p_age_declared_at > timezone('utc', now()) + interval '1 minute'
     or p_legal_accepted_at > timezone('utc', now()) + interval '1 minute'
     or (p_age_declared_at is not null and p_age_declared_at < timezone('utc', now()) - interval '15 minutes')
     or p_legal_accepted_at < timezone('utc', now()) - interval '15 minutes' then
    raise exception 'Signup consent timestamps are invalid';
  end if;
  if p_terms_version is null or length(trim(p_terms_version)) = 0
     or p_privacy_policy_version is null or length(trim(p_privacy_policy_version)) = 0 then
    raise exception 'Legal document versions are required';
  end if;

  insert into public.profiles (
    id, full_name, country_name, country_code, signup_provider,
    age_declared_at, terms_version, privacy_policy_version, legal_accepted_at
  ) values (
    auth.uid(), trim(p_full_name), nullif(trim(p_country_name), ''), p_country_code,
    p_signup_provider, p_age_declared_at, trim(p_terms_version),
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

revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz, text, text, timestamptz) from public;
revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz, text, text, timestamptz) from anon;
revoke all privileges on function public.initialize_signup_profile(text, text, text, text, timestamptz, text, text, timestamptz) from authenticated;
grant execute on function public.initialize_signup_profile(text, text, text, text, timestamptz, text, text, timestamptz) to authenticated;

create or replace function public.complete_account_onboarding()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles;
begin
  if auth.uid() is null then raise exception 'Authentication is required'; end if;
  update public.profiles
    set onboarding_status = 'completed'
    where id = auth.uid()
    returning * into profile_row;
  if profile_row.id is null then raise exception 'Account profile is missing'; end if;
  return profile_row;
end;
$$;

revoke all privileges on function public.complete_account_onboarding() from public;
revoke all privileges on function public.complete_account_onboarding() from anon;
revoke all privileges on function public.complete_account_onboarding() from authenticated;
grant execute on function public.complete_account_onboarding() to authenticated;
