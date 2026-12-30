-- Checks that unlocking a payroll week takes back exactly what locking did, once.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/unlocked-gajian.sql
-- Everything is rolled back at the end.

begin;

create function pg_temp.refused(p_name text, p_sql text, p_like text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception then
    if sqlerrm like p_like then
      raise notice 'ok: refused, %', p_name;
      return;
    end if;
    raise;
  end;
  raise exception 'NOT refused: %', p_name;
end $$;

create function pg_temp.same(p_name text, p_got anyelement, p_want anyelement) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'WRONG %: got %, want %', p_name, p_got, p_want;
  end if;
  raise notice 'ok: %', p_name;
end $$;

create function pg_temp.money() returns text language sql as $$
  select (select string_agg(concat_ws(':', right(id::text, 2), jumlah, sisa, status, jsonb_array_length(cicilan)), ' ' order by id)
          from public.kasbon where id::text like 'dddddddd%')
    || ' kas ' || (select coalesce(sum(case jenis when 'isi' then jumlah else -jumlah end), 0)
                   from public.pettycash where keterangan like '%1999-04-03')
$$;

create function pg_temp.lock_week(p_kas integer default 100000) returns jsonb language sql as $$
  select public.finalize_gajian('dddddddd-0000-4000-8000-000000000010', p_kas, '[]',
    '[{"kasbon_id":"dddddddd-0000-4000-8000-000000000031","nama":"ANI","jumlah":20000},
      {"kasbon_id":"dddddddd-0000-4000-8000-000000000032","nama":"BUDI","jumlah":50000},
      {"kasbon_id":"dddddddd-0000-4000-8000-000000000033","nama":"CICI","jumlah":70000}]', 1, '1999-04-03')
$$;

insert into public.karyawan (id, nama, tim) values
  ('dddddddd-0000-4000-8000-000000000001', 'ANI', 'jahit'),
  ('dddddddd-0000-4000-8000-000000000002', 'BUDI', 'jahit');
insert into public.gajian_minggu (id, tanggal_sabtu) values ('dddddddd-0000-4000-8000-000000000010', '1999-04-03');
insert into public.kasbon (id, karyawan_id, jumlah, sisa, cicilan) values
  ('dddddddd-0000-4000-8000-000000000031', 'dddddddd-0000-4000-8000-000000000001', 100000, 60000, '[{"tanggal":"1999-01-01","jumlah":40000,"keterangan":null}]'),
  ('dddddddd-0000-4000-8000-000000000032', 'dddddddd-0000-4000-8000-000000000002', 50000, 50000, '[]'),
  ('dddddddd-0000-4000-8000-000000000033', 'dddddddd-0000-4000-8000-000000000002', 30000, 30000, '[]');
insert into public.jahit_cards (id, kode_produk, size, warna, qty, status) values
  ('dddddddd-0000-4000-8000-000000000041', 'TES-1', 'Midi', 'HITAM', 5, 'ready_finishing'),
  ('dddddddd-0000-4000-8000-000000000042', 'TES-1', 'Midi', 'HITAM', 5, 'belum_assign'),
  ('dddddddd-0000-4000-8000-000000000043', 'TES-1', 'Midi', 'HITAM', 5, 'belum_assign');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
create temp table made on commit drop as
  select public.save_gaji_jahit(null, '{"gajian_id":"dddddddd-0000-4000-8000-000000000010","karyawan_id":"dddddddd-0000-4000-8000-000000000001","kartu_items":[{"jahit_card_id":"dddddddd-0000-4000-8000-000000000041","kode":"TES-1","jumlah":5}],"total_upah":9000}') as id;
insert into public.gaji_finishing (gajian_id, items) values ('dddddddd-0000-4000-8000-000000000010', '[{"kode_produk":"TES-1","jumlah":5}]');
create temp table before on commit drop as select pg_temp.money() as money;
create temp table cards on commit drop as select null::text as state;

select pg_temp.refused('unlocking an open week', $$select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true)$$, '%sudah tidak dikunci%');

-- Lock, look, unlock.
select pg_temp.lock_week();
update cards set state = (select string_agg(status, ',' order by id) from public.jahit_cards where id::text like 'dddddddd%');
select pg_temp.same('locking cuts and fills Kas once', pg_temp.money(),
  '31:100000:40000:belum:2 32:50000:0:lunas:1 33:30000:0:lunas:1 kas 100000');
select pg_temp.same('the look says what comes back', public.unlock_gajian('dddddddd-0000-4000-8000-000000000010'),
  '{"kas":{"jumlah":100000},"problems":[],"kasbon":[{"nama":"ANI","jumlah":20000,"sisa":40000,"sisa_baru":60000},{"nama":"BUDI","jumlah":50000,"sisa":0,"sisa_baru":50000},{"nama":"CICI","jumlah":70000,"sisa":0,"sisa_baru":30000}]}'::jsonb);
select pg_temp.same('the look changes nothing', pg_temp.money(),
  '31:100000:40000:belum:2 32:50000:0:lunas:1 33:30000:0:lunas:1 kas 100000');
select pg_temp.refused('deleting a locked week', $$select public.delete_gajian_periode('dddddddd-0000-4000-8000-000000000010')$$, '%masih dikunci%');
select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true);
select pg_temp.same('unlocking gives back exactly that', pg_temp.money(), (select money from before));
select pg_temp.same('the week is open again', (select status from public.gajian_minggu where id = 'dddddddd-0000-4000-8000-000000000010'), 'draft');
select pg_temp.same('the unlock is on record', (select jsonb_array_length(unlock_log) from public.gajian_minggu where id = 'dddddddd-0000-4000-8000-000000000010'), 1);
select pg_temp.same('the app role is back', auth.role(), 'authenticated');
select pg_temp.refused('a second press', $$select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true)$$, '%sudah tidak dikunci%');
select pg_temp.same('a second press gives nothing back', pg_temp.money(), (select money from before));

-- Lock again: once more, not twice.
update public.gaji_jahit set total_upah = 8000 where id = (select id from made);
select pg_temp.lock_week();
select pg_temp.same('locking again cuts once', pg_temp.money(),
  '31:100000:40000:belum:2 32:50000:0:lunas:1 33:30000:0:lunas:1 kas 100000');
select pg_temp.same('locking again counts the correction', (select total_jahit from public.gajian_minggu where id = 'dddddddd-0000-4000-8000-000000000010'), 8000);
select pg_temp.same('locking again takes no more sewing cards',
  (select string_agg(status, ',' order by id) from public.jahit_cards where id::text like 'dddddddd%'), (select state from cards));

-- A payment after the lock stays.
select public.pay_kasbon('dddddddd-0000-4000-8000-000000000031', '1999-04-05', 10000);
select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true);
select pg_temp.same('a later payment stays paid', (select sisa || ':' || jsonb_array_length(cicilan) from public.kasbon where id = 'dddddddd-0000-4000-8000-000000000031'), '50000:2');

-- A cut that was changed by hand stops everything.
select pg_temp.lock_week();
create temp table locked on commit drop as select pg_temp.money() as money;
select public.update_kasbon_riwayat('dddddddd-0000-4000-8000-000000000032', 'cicilan', 0, '1999-04-03', 40000, 'Potongan gajian 1999-04-03');
select pg_temp.same('the look names the problem',
  public.unlock_gajian('dddddddd-0000-4000-8000-000000000010') -> 'problems' ->> 0 like 'Potongan kasbon BUDI sebesar Rp 50.000 %', true);
select pg_temp.refused('unlocking with a changed cut', $$select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true)$$, 'Potongan kasbon BUDI%');
select pg_temp.same('and nobody else is touched', (select sisa from public.kasbon where id = 'dddddddd-0000-4000-8000-000000000031'), 30000);
select public.update_kasbon_riwayat('dddddddd-0000-4000-8000-000000000032', 'cicilan', 0, '1999-04-03', 50000, 'Potongan gajian 1999-04-03');

-- So does a changed Kas entry; a deleted one is only reported.
update public.pettycash set jumlah = 90000 where keterangan like '%1999-04-03';
select pg_temp.refused('unlocking with a changed Kas entry', $$select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true)$$, 'Isi kas dari gajian ini sudah diubah%');
select pg_temp.same('and no kasbon is touched', (select sisa from public.kasbon where id = 'dddddddd-0000-4000-8000-000000000031'), 30000);
delete from public.pettycash where keterangan like '%1999-04-03';
select pg_temp.same('a deleted Kas entry is reported',
  public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true) -> 'kas', '{"jumlah":100000,"dihapus":true}'::jsonb);

-- A week locked before this feature: found by its text.
select pg_temp.lock_week();
reset role;
select set_config('request.jwt.claims', '', true);
update public.gajian_minggu set lock_effects = null where id = 'dddddddd-0000-4000-8000-000000000010';
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true);
select pg_temp.same('an older locked week comes back the same', pg_temp.money(),
  '31:100000:50000:belum:2 32:50000:50000:belum:0 33:30000:30000:belum:0 kas 0');

-- Delete after unlocking: the sewing card can be paid again.
select public.delete_gajian_periode('dddddddd-0000-4000-8000-000000000010');
select pg_temp.same('its sewing card comes back', (select status || ':' || (gajian_jahit_id is null) from public.jahit_cards where id = 'dddddddd-0000-4000-8000-000000000041'), 'ready_finishing:true');

-- A kasbon that was deleted meanwhile is only reported.
insert into public.gajian_minggu (id, tanggal_sabtu) values ('dddddddd-0000-4000-8000-000000000010', '1999-04-03');
select pg_temp.lock_week(0);
delete from public.kasbon where id = 'dddddddd-0000-4000-8000-000000000033';
select pg_temp.same('a deleted kasbon is reported',
  public.unlock_gajian('dddddddd-0000-4000-8000-000000000010', true) -> 'kasbon' -> 2, '{"nama":"CICI","jumlah":70000,"dihapus":true}'::jsonb);

rollback;
