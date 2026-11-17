-- Read-only Supabase audit queries for public.profiles.
-- Run these as a privileged database administrator in the target project.
-- These statements only SELECT catalog metadata; they do not change data.

-- 1. Table owner, RLS state and forced-RLS state.
select
  n.nspname as schema_name,
  c.relname as table_name,
  pg_get_userbyid(c.relowner) as table_owner,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as force_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'profiles';

-- 2. Effective table-level privileges, including PUBLIC where present.
select
  grantee,
  privilege_type,
  is_grantable
from information_schema.table_privileges
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type;

-- 3. Effective column-level privileges.
select
  grantee,
  column_name,
  privilege_type,
  is_grantable
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, column_name, privilege_type;

-- 4. Direct privilege checks for the browser roles. A true UPDATE result is
-- unexpected for anon/authenticated at table level after hardening.
select
  has_table_privilege('anon', 'public.profiles', 'SELECT') as anon_select,
  has_table_privilege('anon', 'public.profiles', 'INSERT') as anon_insert,
  has_table_privilege('anon', 'public.profiles', 'UPDATE') as anon_table_update,
  has_table_privilege('anon', 'public.profiles', 'DELETE') as anon_delete,
  has_table_privilege('authenticated', 'public.profiles', 'SELECT') as authenticated_select,
  has_table_privilege('authenticated', 'public.profiles', 'INSERT') as authenticated_insert,
  has_table_privilege('authenticated', 'public.profiles', 'UPDATE') as authenticated_table_update,
  has_table_privilege('authenticated', 'public.profiles', 'DELETE') as authenticated_delete;

-- 5. Column checks for the authenticated role. Only the three editable
-- columns should have INSERT/UPDATE privileges.
select
  column_name,
  has_column_privilege('authenticated', 'public.profiles', column_name, 'INSERT') as can_insert,
  has_column_privilege('authenticated', 'public.profiles', column_name, 'UPDATE') as can_update
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
order by ordinal_position;

-- 6. Role memberships and inheritance which may provide privileges indirectly.
select
  parent.rolname as granted_role,
  member.rolname as member_role,
  member.rolinherit as member_inherits,
  parent.rolinherit as granted_role_inherits,
  member.rolcanlogin as member_can_login
from pg_auth_members m
join pg_roles parent on parent.oid = m.roleid
join pg_roles member on member.oid = m.member
where member.rolname in ('anon', 'authenticated')
   or parent.rolname in ('anon', 'authenticated')
order by member.rolname, parent.rolname;

-- 7. Policies currently installed on the table.
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'profiles'
order by policyname;

-- 8. Default privileges that could affect future objects created by owners.
-- This does not change existing privileges, but identifies broad defaults
-- that should be reviewed separately.
select
  owner.rolname as object_owner,
  coalesce(ns.nspname, '<any schema>') as schema_name,
  d.defaclobjtype as object_type,
  coalesce(grantee.rolname, 'PUBLIC') as grantee,
  privilege_type,
  is_grantable
from pg_default_acl d
join pg_roles owner on owner.oid = d.defaclrole
left join pg_namespace ns on ns.oid = d.defaclnamespace
cross join lateral aclexplode(d.defaclacl) acl
left join pg_roles grantee on grantee.oid = acl.grantee
where acl.privilege_type in ('UPDATE', 'INSERT', 'DELETE', 'SELECT')
order by object_owner, schema_name, object_type, grantee, privilege_type;
