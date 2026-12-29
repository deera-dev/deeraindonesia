create table if not exists public.app_errors (
  id uuid primary key default gen_random_uuid(),
  app text not null,
  fingerprint text not null,
  message text not null,
  stack text,
  path text,
  browser text,
  source text not null,
  count integer not null default 1,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (app, fingerprint)
);

create index if not exists app_errors_last_seen_idx on public.app_errors (last_seen desc);

alter table public.app_errors enable row level security;

revoke all on table public.app_errors from public, anon, authenticated;

create or replace function public.report_app_error(
  p_app text,
  p_fingerprint text,
  p_message text,
  p_stack text,
  p_path text,
  p_browser text,
  p_source text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.app_errors
  set count = count + 1,
      last_seen = now(),
      message = p_message,
      stack = p_stack,
      path = p_path,
      browser = p_browser
  where app = p_app and fingerprint = p_fingerprint;
  if found then
    return;
  end if;

  if (select count(*) from public.app_errors where first_seen > now() - interval '1 day') >= 500 then
    return;
  end if;

  insert into public.app_errors (app, fingerprint, message, stack, path, browser, source)
  values (p_app, p_fingerprint, p_message, p_stack, p_path, p_browser, p_source)
  on conflict (app, fingerprint) do update
  set count = public.app_errors.count + 1, last_seen = now();
end;
$$;

revoke execute on function public.report_app_error(text, text, text, text, text, text, text)
from public, anon, authenticated;

grant execute on function public.report_app_error(text, text, text, text, text, text, text)
to service_role;
