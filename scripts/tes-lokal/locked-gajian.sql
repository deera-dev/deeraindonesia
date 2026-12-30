-- Checks that a locked payroll week can't change from the apps, and that the rest still works.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/locked-gajian.sql
-- Everything is rolled back at the end.

begin;

create function pg_temp.refused(p_name text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when raise_exception then
    if sqlerrm like 'Gajian ini sudah dikunci%' then
      raise notice 'ok: refused, %', p_name;
      return;
    end if;
    raise;
  end;
  raise exception 'NOT refused: %', p_name;
end $$;

create function pg_temp.allowed(p_name text, p_sql text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise notice 'ok: allowed, %', p_name;
end $$;

insert into public.karyawan (id, nama, tim) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'TES JAHIT', 'jahit');
insert into public.gajian_minggu (id, tanggal_sabtu) values
  ('aaaaaaaa-0000-4000-8000-000000000010', '1999-01-02'),
  ('aaaaaaaa-0000-4000-8000-000000000020', '1999-01-09');
insert into public.kasbon (id, karyawan_id, jumlah, sisa) values
  ('aaaaaaaa-0000-4000-8000-000000000030', 'aaaaaaaa-0000-4000-8000-000000000001', 50000, 50000);
insert into public.jahit_cards (id, kode_produk, size, warna, qty, status) values
  ('aaaaaaaa-0000-4000-8000-000000000040', 'TES-01', 'Midi', 'HITAM', 5, 'ready_finishing'),
  ('aaaaaaaa-0000-4000-8000-000000000041', 'TES-02', 'Midi', 'HITAM', 5, 'ready_finishing');
insert into public.cmt_jahit_kirim (id, kirim_no, nama_vendor, kode_produk, size, warna, qty, status, tanggal_kirim)
values ('aaaaaaaa-0000-4000-8000-000000000050', 'TES', 'TES', 'TES-01', 'Midi', 'HITAM', 5, 'setor', '1999-01-01');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);

-- Draft week: every team can add.
insert into public.gaji_potong (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000101', 'aaaaaaaa-0000-4000-8000-000000000010', 1000);
insert into public.gaji_finishing (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000102', 'aaaaaaaa-0000-4000-8000-000000000010', 1000);
insert into public.gaji_qc (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000103', 'aaaaaaaa-0000-4000-8000-000000000010', 1000);
insert into public.gaji_kreatif (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000104', 'aaaaaaaa-0000-4000-8000-000000000010', 1000);
insert into public.gaji_cmt (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000105', 'aaaaaaaa-0000-4000-8000-000000000010', 1000);
insert into public.gaji_potong (id, gajian_id, total_upah) values ('aaaaaaaa-0000-4000-8000-000000000201', 'aaaaaaaa-0000-4000-8000-000000000020', 1000);
create temp table made on commit drop as
  select public.save_gaji_jahit(null, jsonb_build_object(
    'gajian_id', 'aaaaaaaa-0000-4000-8000-000000000010',
    'karyawan_id', 'aaaaaaaa-0000-4000-8000-000000000001',
    'kartu_items', jsonb_build_array(jsonb_build_object('jahit_card_id', 'aaaaaaaa-0000-4000-8000-000000000040', 'kode', 'TES-01', 'jumlah', 5)),
    'total_upah', 1000)) as jahit_id;
select pg_temp.allowed('extras of a draft week',
  $$update public.gajian_minggu set pettycash = 10 where id = 'aaaaaaaa-0000-4000-8000-000000000010'$$);
select pg_temp.allowed('locking a draft week',
  $$select public.finalize_gajian('aaaaaaaa-0000-4000-8000-000000000010', 0, '[]',
    '[{"kasbon_id":"aaaaaaaa-0000-4000-8000-000000000030","jumlah":20000}]', 6000, '1999-01-02')$$);

-- Locked week: nothing in it changes.
do $$
declare
  t text;
begin
  foreach t in array array['gaji_potong', 'gaji_jahit', 'gaji_finishing', 'gaji_qc', 'gaji_kreatif', 'gaji_cmt'] loop
    perform pg_temp.refused('add to ' || t, format(
      'insert into public.%I (gajian_id, total_upah) values (''aaaaaaaa-0000-4000-8000-000000000010'', 5)', t));
    perform pg_temp.refused('change ' || t, format(
      'update public.%I set total_upah = 5 where gajian_id = ''aaaaaaaa-0000-4000-8000-000000000010''', t));
    perform pg_temp.refused('delete from ' || t, format(
      'delete from public.%I where gajian_id = ''aaaaaaaa-0000-4000-8000-000000000010''', t));
  end loop;
end $$;
select pg_temp.refused('move an entry out',
  $$update public.gaji_potong set gajian_id = 'aaaaaaaa-0000-4000-8000-000000000020' where id = 'aaaaaaaa-0000-4000-8000-000000000101'$$);
select pg_temp.refused('move an entry in',
  $$update public.gaji_potong set gajian_id = 'aaaaaaaa-0000-4000-8000-000000000010' where id = 'aaaaaaaa-0000-4000-8000-000000000201'$$);
select pg_temp.refused('extras, kasbon cuts and total',
  $$update public.gajian_minggu set kasbon_deductions = '[]', total_request = 1 where id = 'aaaaaaaa-0000-4000-8000-000000000010'$$);
select pg_temp.refused('back to draft',
  $$update public.gajian_minggu set status = 'draft' where id = 'aaaaaaaa-0000-4000-8000-000000000010'$$);
select pg_temp.refused('save_gaji_jahit, new entry',
  $$select public.save_gaji_jahit(null, '{"gajian_id":"aaaaaaaa-0000-4000-8000-000000000010","kartu_items":[{"jahit_card_id":"aaaaaaaa-0000-4000-8000-000000000041"}],"total_upah":9}')$$);
select pg_temp.refused('save_gaji_jahit, edit',
  $$select public.save_gaji_jahit((select jahit_id from made), '{"gajian_id":"aaaaaaaa-0000-4000-8000-000000000010","kartu_items":[],"total_upah":9}')$$);
select pg_temp.refused('delete_gaji_jahit', $$select public.delete_gaji_jahit((select jahit_id from made))$$);
select pg_temp.refused('sync_pending_cmt_into_gajian',
  $$select public.sync_pending_cmt_into_gajian('aaaaaaaa-0000-4000-8000-000000000010', '{"jahitIds":["aaaaaaaa-0000-4000-8000-000000000050"],"totalUpah":7}')$$);

-- A refused call leaves cards, deposits and kasbon as they were.
do $$
begin
  assert (select status from public.jahit_cards where id = 'aaaaaaaa-0000-4000-8000-000000000040') = 'done', 'paid card stays paid';
  assert (select gajian_jahit_id from public.jahit_cards where id = 'aaaaaaaa-0000-4000-8000-000000000040') = (select jahit_id from made), 'paid card keeps its entry';
  assert (select status from public.jahit_cards where id = 'aaaaaaaa-0000-4000-8000-000000000041') = 'ready_finishing', 'other card stays unpaid';
  assert (select gaji_cmt_id from public.cmt_jahit_kirim where id = 'aaaaaaaa-0000-4000-8000-000000000050') is null, 'deposit stays unpaid';
  assert (select sisa from public.kasbon where id = 'aaaaaaaa-0000-4000-8000-000000000030') = 30000, 'kasbon is cut once';
  raise notice 'ok: cards, deposits and kasbon did not move';
end $$;

-- Still allowed.
select pg_temp.allowed('finishing results into stock',
  $$select public.apply_finishing_stock_intake('aaaaaaaa-0000-4000-8000-000000000102',
    '[{"kode":"TES-02","size":"Midi","warna":"HITAM","qtyDitambahkan":5,"qtyKartu":5,"cardId":"aaaaaaaa-0000-4000-8000-000000000041"}]')$$);
select pg_temp.allowed('entries of another, open week',
  $$update public.gaji_potong set total_upah = 2 where id = 'aaaaaaaa-0000-4000-8000-000000000201'$$);
select pg_temp.allowed('deleting one entry of an open week',
  $$delete from public.gaji_potong where id = 'aaaaaaaa-0000-4000-8000-000000000201'$$);
select pg_temp.allowed('paying a kasbon outside payroll',
  $$update public.kasbon set sisa = 0, status = 'lunas' where id = 'aaaaaaaa-0000-4000-8000-000000000030'$$);

reset role;
select set_config('request.jwt.claims', '', true);
select pg_temp.allowed('a repair in the SQL editor',
  $$update public.gaji_potong set catatan = 'x' where id = 'aaaaaaaa-0000-4000-8000-000000000101'$$);

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select pg_temp.allowed('deleting a whole locked week',
  $$select public.delete_gajian_periode('aaaaaaaa-0000-4000-8000-000000000010')$$);
do $$
begin
  assert not exists (select 1 from public.gaji_jahit where gajian_id = 'aaaaaaaa-0000-4000-8000-000000000010'), 'entries go with the week';
end $$;

rollback;
