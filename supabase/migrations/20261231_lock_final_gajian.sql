-- A locked payroll week (gajian_minggu.status = 'final') can no longer change from the apps.
-- Triggers cover every way in: edge functions, RPCs and direct table calls.
-- The SQL editor and the service role still can, for repairs.
-- Deleting a whole week stays possible: its rows go after the week itself is gone.
-- Undo: supabase/after-go-live/undo-lock-final-gajian.sql

begin;
set local lock_timeout = '5s';

create or replace function public.reject_change_in_final_gajian()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_status text;
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      v_ids := array[new.gajian_id];
    elsif tg_op = 'DELETE' then
      v_ids := array[old.gajian_id];
    else
      v_ids := array[old.gajian_id, new.gajian_id];
    end if;

    -- FOR SHARE waits for a lock that is being set right now, then reads its result.
    for v_status in
      select g.status from public.gajian_minggu g
      where g.id = any (v_ids)
      order by g.id
      for share
    loop
      if v_status = 'final' then
        raise exception 'Gajian ini sudah dikunci, jadi isinya tidak bisa diubah.';
      end if;
    end loop;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function public.reject_change_of_final_gajian()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'final' and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'Gajian ini sudah dikunci, jadi isinya tidak bisa diubah.';
  end if;
  return new;
end;
$$;

revoke execute on function
  public.reject_change_in_final_gajian(),
  public.reject_change_of_final_gajian()
from public, anon, authenticated;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'gaji_potong', 'gaji_jahit', 'gaji_finishing', 'gaji_qc', 'gaji_kreatif', 'gaji_cmt'
  ] loop
    execute format('drop trigger if exists lock_final_gajian on public.%I', v_table);
    execute format(
      'create trigger lock_final_gajian before insert or update or delete on public.%I
       for each row execute function public.reject_change_in_final_gajian()',
      v_table
    );
  end loop;
end $$;

drop trigger if exists lock_final_gajian on public.gajian_minggu;
create trigger lock_final_gajian before update on public.gajian_minggu
  for each row execute function public.reject_change_of_final_gajian();

commit;
