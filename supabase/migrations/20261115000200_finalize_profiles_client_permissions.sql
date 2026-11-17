-- D4-B.1.1: finalize browser permissions for the profiles table.
-- Forward-only: do not rewrite the earlier profile migrations.
-- This removes direct and PUBLIC table privileges before restoring the
-- deliberately narrow authenticated grants.

revoke all privileges on table public.profiles from public;
revoke all privileges on table public.profiles from anon;
revoke all privileges on table public.profiles from authenticated;

grant select on table public.profiles to authenticated;
grant insert (id, full_name, country_name, country_code)
  on table public.profiles to authenticated;
grant update (full_name, country_name, country_code)
  on table public.profiles to authenticated;

-- No DELETE privilege is granted to browser roles. Lifecycle fields remain
-- writable only through a future trusted account-lifecycle operation.
