-- D4-B.1: expose only user-editable profile columns to the browser role.
-- This is forward-only because the original migration may already be deployed.

revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;

grant select on table public.profiles to authenticated;
grant insert (id, full_name, country_name, country_code)
  on table public.profiles to authenticated;
grant update (full_name, country_name, country_code)
  on table public.profiles to authenticated;

-- There is intentionally no authenticated DELETE grant. Lifecycle fields are
-- written only by a future trusted account-lifecycle operation.
