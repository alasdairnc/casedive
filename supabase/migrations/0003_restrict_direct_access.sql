-- 0003_restrict_direct_access.sql
-- Take away direct table access from the browser roles.
--
-- The browser uses Supabase only to sign in. Every table read and write goes
-- through the API (api/user-data.js, api/_subscription.js) with the
-- service-role key. Supabase still grants the anon and authenticated roles
-- table privileges by default, so a signed-in user holding the public browser
-- key could write to their own rows straight through PostgREST and skip the
-- item caps and field limits in api/user-data.js. RLS (0001, 0002) keeps users
-- out of each other's rows but does not limit how much they write to their own.
--
-- RLS and the existing policies stay in place as a second layer: if a grant
-- ever comes back, users are still held to their own rows. The service_role
-- grants are not touched, so the API and cloud sync carry on as before.
--
-- public.rls_auto_enable() is left alone on purpose. It returns event_trigger,
-- so it cannot be called through the API, and it is what turns RLS on for new
-- tables.
--
-- Idempotent: safe to run more than once. Run 0001 and 0002 first, then run
-- this in the Supabase SQL editor. It is one transaction: if any statement
-- fails, nothing changes.

begin;

revoke all privileges on table
  public.user_bookmarks,
  public.user_history,
  public.user_scenarios,
  public.subscriptions
from anon, authenticated;

-- Pin the trigger function's search_path (Supabase advisor:
-- function_search_path_mutable). Empty is safe here: the body only calls
-- now(), and pg_catalog is always searched.
alter function public.set_updated_at() set search_path = '';

commit;

-- Verify (read-only). Expect four rows. In each: the anon and authenticated
-- columns are false, service_role_ok and rls_enabled are true, policies is at
-- least 1, and function_config is {"search_path=\"\""}.
select
  c.relname as table_name,
  has_table_privilege('anon', c.oid,
    'select, insert, update, delete, truncate, references, trigger')
    or has_any_column_privilege('anon', c.oid,
      'select, insert, update, references') as anon_access,
  has_table_privilege('authenticated', c.oid,
    'select, insert, update, delete, truncate, references, trigger')
    or has_any_column_privilege('authenticated', c.oid,
      'select, insert, update, references') as authenticated_access,
  has_table_privilege('service_role', c.oid, 'select')
    and has_table_privilege('service_role', c.oid, 'insert')
    and has_table_privilege('service_role', c.oid, 'update')
    and has_table_privilege('service_role', c.oid, 'delete') as service_role_ok,
  c.relrowsecurity as rls_enabled,
  (select count(*) from pg_policies p
    where p.schemaname = 'public' and p.tablename = c.relname) as policies,
  (select f.proconfig from pg_proc f
    where f.oid = 'public.set_updated_at()'::regprocedure) as function_config
from pg_class c
where c.oid in (
  'public.user_bookmarks'::regclass,
  'public.user_history'::regclass,
  'public.user_scenarios'::regclass,
  'public.subscriptions'::regclass
)
order by c.relname;

-- Undo. This restores Supabase's default grants, which reopens the direct
-- writes described above. To use it, run these statements without the leading
-- dashes:
--
-- begin;
-- grant all privileges on table
--   public.user_bookmarks,
--   public.user_history,
--   public.user_scenarios,
--   public.subscriptions
-- to anon, authenticated;
-- alter function public.set_updated_at() reset search_path;
-- commit;
