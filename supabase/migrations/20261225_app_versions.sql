create table if not exists public.app_versions (
  app text primary key check (app in ('admin', 'catalog', 'finance', 'pos', 'studio')),
  url text,
  version text,
  built_at timestamptz,
  checked_at timestamptz,
  changed_at timestamptz,
  pending_request_id bigint
);

alter table public.app_versions enable row level security;

revoke all on table public.app_versions from public, anon, authenticated;

insert into public.app_versions (app, url) values
  ('admin', 'https://admin.deera.id/version.json'),
  ('catalog', 'https://catalog.deera.id/version.json'),
  ('finance', 'https://finance.deera.id/version.json'),
  ('pos', 'https://pos.deera.id/version.json'),
  ('studio', null)
on conflict (app) do nothing;

create or replace function public.refresh_app_versions() returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  resp record;
  body jsonb;
  new_version text;
  new_built_at timestamptz;
begin
  for r in select * from public.app_versions where url is not null loop
    if r.pending_request_id is not null then
      select status_code, content into resp
      from net._http_response
      where id = r.pending_request_id;

      if found and resp.status_code = 200 then
        begin
          body := resp.content::jsonb;
          new_version := left(body ->> 'version', 40);
          new_built_at := (body ->> 'builtAt')::timestamptz;
        exception when others then
          new_version := null;
          new_built_at := null;
        end;

        if new_version is not null and new_built_at is not null then
          update public.app_versions
          set changed_at = case when version is distinct from new_version then now() else changed_at end,
              version = new_version,
              built_at = new_built_at,
              checked_at = now()
          where app = r.app;
        end if;
      end if;
    end if;

    update public.app_versions
    set pending_request_id = net.http_get(
      url := r.url || '?t=' || floor(extract(epoch from now()))::bigint,
      timeout_milliseconds := 10000
    )
    where app = r.app;
  end loop;
end;
$$;

revoke execute on function public.refresh_app_versions() from public, anon, authenticated;

create or replace function public.get_app_version(p_app text)
returns table (version text, built_at timestamptz, checked_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select v.version, v.built_at, v.checked_at
  from public.app_versions v
  where v.app = p_app;
$$;

revoke execute on function public.get_app_version(text) from public;
revoke execute on function public.get_app_version(text) from anon, authenticated;
grant execute on function public.get_app_version(text) to service_role;

select cron.unschedule(jobid) from cron.job where jobname = 'refresh-app-versions';
select cron.schedule('refresh-app-versions', '*/2 * * * *', 'select public.refresh_app_versions()');
