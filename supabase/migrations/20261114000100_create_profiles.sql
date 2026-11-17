-- D4-B: the application profile is keyed by the immutable Supabase Auth user id.
-- This migration intentionally contains no service-role or client-side secrets.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  country_name text,
  country_code text,
  signup_provider text not null default 'email'
    check (signup_provider in ('email', 'google', 'github', 'unknown')),
  onboarding_status text not null default 'incomplete'
    check (onboarding_status in ('incomplete', 'completed')),
  age_declared_at timestamptz,
  terms_version text,
  privacy_policy_version text,
  legal_accepted_at timestamptz,
  deletion_status text not null default 'active'
    check (deletion_status in ('active', 'pending')),
  scheduled_deletion_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_country_code_format check (
    country_code is null or country_code ~ '^[A-Z]{2}$'
  ),
  constraint profiles_pending_deletion_schedule check (
    deletion_status = 'active' or scheduled_deletion_at is not null
  )
);

create index if not exists profiles_deletion_status_schedule_idx
  on public.profiles (deletion_status, scheduled_deletion_at);

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_profiles_updated_at();

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Profile rows are removed by the auth.users foreign key. There is deliberately
-- no public delete policy: account deletion is a trusted backend operation.
