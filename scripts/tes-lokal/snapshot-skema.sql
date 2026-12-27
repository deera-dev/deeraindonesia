-- Hanya membaca. Simpan hasil kolom ddl di luar repo, karena berisi aturan akses.
with
seqs as (select string_agg(format('CREATE SEQUENCE IF NOT EXISTS public.%I;', sequencename), E'\n') s from pg_sequences where schemaname='public'),
tbls as (
  select string_agg(format(E'CREATE TABLE public.%I (\n%s\n);', c.relname, cols), E'\n\n' order by c.relname) s
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  cross join lateral (
    select string_agg(format('  %I %s%s%s', a.attname, format_type(a.atttypid,a.atttypmod),
      case when d.adbin is not null then ' DEFAULT '||pg_get_expr(d.adbin,d.adrelid) else '' end,
      case when a.attnotnull then ' NOT NULL' else '' end), E',\n' order by a.attnum) cols
    from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
    where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) x
  where n.nspname='public' and c.relkind='r'),
cons as (
  select string_agg(format('ALTER TABLE public.%I ADD CONSTRAINT %I %s;', c.relname, k.conname, pg_get_constraintdef(k.oid)), E'\n' order by case k.contype when 'p' then 0 when 'u' then 1 when 'c' then 2 else 3 end, c.relname, k.conname) s
  from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r' and k.contype in ('p','u','c','f','x')),
idx as (
  select string_agg(pg_get_indexdef(i.indexrelid)||';', E'\n' order by ic.relname) s
  from pg_index i join pg_class ic on ic.oid=i.indexrelid join pg_class c on c.oid=i.indrelid join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and not exists (select 1 from pg_constraint k where k.conindid=i.indexrelid)),
fns as (
  select string_agg(pg_get_functiondef(p.oid)||';', E'\n\n' order by p.proname) s
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.prokind in ('f','p') and not exists(select 1 from pg_depend d where d.objid=p.oid and d.deptype='e')),
vws as (
  select string_agg(format(E'CREATE OR REPLACE VIEW public.%I %s AS\n%s', c.relname, case when c.reloptions is not null then 'WITH ('||array_to_string(c.reloptions,', ')||')' else '' end, pg_get_viewdef(c.oid)), E'\n\n' order by c.oid) s
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v'),
trg as (
  select string_agg(pg_get_triggerdef(t.oid)||';', E'\n') s
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal),
rls as (
  select string_agg(format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', c.relname), E'\n' order by c.relname) s
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relrowsecurity),
pol as (
  select string_agg(format('CREATE POLICY %I ON public.%I AS %s FOR %s TO %s%s%s;', policyname, tablename, permissive, cmd, array_to_string(roles, ', '),
    case when qual is not null then ' USING ('||qual||')' else '' end,
    case when with_check is not null then ' WITH CHECK ('||with_check||')' else '' end), E'\n' order by tablename, policyname) s
  from pg_policies where schemaname='public'),
pub as (
  select string_agg(format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tablename), E'\n') s from pg_publication_tables where schemaname='public'),
acl_obj as (
  select format('TABLE public.%I', c.relname) obj, c.relacl acl, c.relname nm
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v','m')
  union all
  select format('FUNCTION public.%I(%s)', p.proname, pg_get_function_identity_arguments(p.oid)), p.proacl, p.proname
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.prokind in ('f','p') and not exists(select 1 from pg_depend d where d.objid=p.oid and d.deptype='e')),
acl as (
  select string_agg(stmt, E'\n' order by nm, ord, stmt) s from (
    select nm, 0 ord, format('REVOKE ALL ON %s FROM PUBLIC, anon, authenticated, service_role;', obj) stmt from acl_obj where acl is not null
    union all
    select o.nm, 1, format('GRANT %s ON %s TO %s;', e.privilege_type, o.obj, case when e.grantee=0 then 'PUBLIC' else quote_ident(r.rolname) end)
    from acl_obj o cross join lateral aclexplode(o.acl) e left join pg_roles r on r.oid=e.grantee
    where o.acl is not null and (e.grantee=0 or r.rolname in ('anon','authenticated','service_role'))) x)
select concat_ws(E'\n\n-- ====\n\n',
 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;'||E'\n'||'CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;',
 (select s from seqs),(select s from tbls),(select s from cons),(select s from idx),(select s from vws),(select s from fns),(select s from trg),(select s from rls),(select s from pol),(select s from pub),(select s from acl)) as ddl;
