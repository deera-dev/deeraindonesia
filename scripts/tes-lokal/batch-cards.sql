-- Checks that editing a production batch leaves no old sewing cards or cutting targets behind,
-- and that finished, paid, and vendor cards stay as they are.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/batch-cards.sql
-- Everything is rolled back at the end.

begin;

create function pg_temp.same(p_name text, p_got text, p_want text) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'WRONG, %: got % instead of %', p_name, p_got, p_want;
  end if;
  raise notice 'ok: %', p_name;
end $$;

-- '{"Midi": {"HITAM": 9}}' as the sizes column has it.
create function pg_temp.sizes(p jsonb) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('size', s.key, 'warna',
    (select jsonb_agg(jsonb_build_object('warna', w.key, 'qty', w.value)) from jsonb_each(s.value) w)))
  from jsonb_each(p) s
$$;

create function pg_temp.edit(p jsonb) returns jsonb language plpgsql as $$
declare v_id uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
begin
  perform public.update_produksi_batch(v_id, 'TES-B1', 'TES-B1', '1999-01-01', 1, pg_temp.sizes(p),
    '[]', 'TES', null, 0, null, null, '[]', '{}');
  return public.sync_batch_jahit_cards(v_id, 'TES-B1', pg_temp.sizes(p));
end $$;

create function pg_temp.cards() returns text language sql as $$
  select coalesce(string_agg(format('%s/%s/%s/%s%s', size, warna, qty, status,
    coalesce('/' || karyawan_nama, '')), ' ' order by size, warna), '')
  from public.jahit_cards where batch_id = 'bbbbbbbb-0000-4000-8000-000000000001'
$$;

create function pg_temp.targets() returns text language sql as $$
  select coalesce(string_agg(format('%s/%s/%s', size, warna, expected_qty), ' ' order by size, warna), '')
  from public.expected_stok where kode = 'TES-B1'
$$;

insert into public.karyawan (id, nama) values ('bbbbbbbb-0000-4000-8000-000000000009', 'TES JAHIT');
insert into public.products (kode, variants, warna) values ('TES-B1', '[]', '{}');
insert into public.produksi_batch (id, batch_no, kode_produk, tanggal_produksi, total_kain, sizes) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'TES', 'TES-B1', '1999-01-01', 0, '[]');

do $$
declare
  v_id uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
  v_out jsonb;
  v_before text;
  v_card uuid;
begin
  v_out := pg_temp.edit('{"Midi Jumbo": {"COKLAT": 9, "PINK": 10}}');
  perform pg_temp.same('a new batch gets one card per size and color', pg_temp.cards(),
    'Midi Jumbo/COKLAT/9/belum_assign Midi Jumbo/PINK/10/belum_assign');
  perform pg_temp.same('new cards are reported', jsonb_array_length(v_out -> 'inserted')::text, '2');

  update public.jahit_cards set karyawan_id = 'bbbbbbbb-0000-4000-8000-000000000009', karyawan_nama = 'TES'
  where batch_id = v_id and warna = 'PINK' returning id into v_card;
  v_out := pg_temp.edit('{"Midi": {"COKLAT": 9, "PINK": 12}}');
  perform pg_temp.same('another size moves the cards and keeps the sewer', pg_temp.cards(),
    'Midi/COKLAT/9/belum_assign Midi/PINK/12/belum_assign/TES');
  perform pg_temp.same('a moved card keeps its barcode',
    (select warna from public.jahit_cards where id = v_card), 'PINK');
  perform pg_temp.same('the old size leaves the cutting target', pg_temp.targets(), 'Midi/COKLAT/9 Midi/PINK/12');

  update public.jahit_cards set status = 'done', done_at = now() where batch_id = v_id;
  v_before := (select string_agg(c::text, ' ' order by id) from public.jahit_cards c where batch_id = v_id);
  v_out := pg_temp.edit('{"Midi Jumbo": {"COKLAT": 9, "PINK": 12}}');
  v_out := pg_temp.edit('{"Midi Jumbo": {"COKLAT": 9, "PINK": 12}}');
  perform pg_temp.same('finished cards stay the same and get no double after a size change',
    (select string_agg(c::text, ' ' order by id) from public.jahit_cards c where batch_id = v_id), v_before);
  v_out := pg_temp.edit('{"Midi": {"COKLAT": 9, "MERAH MUDA": 12}}');
  perform pg_temp.same('finished cards get no double after a color got another name',
    (select string_agg(c::text, ' ' order by id) from public.jahit_cards c where batch_id = v_id), v_before);
  v_out := pg_temp.edit('{"Midi": {"COKLAT": 9, "PINK": 12, "UNGU": 4}}');
  perform pg_temp.same('a color added later gets its card', pg_temp.cards(),
    'Midi/COKLAT/9/done Midi/PINK/12/done/TES Midi/UNGU/4/belum_assign');
  v_out := pg_temp.edit('{"Midi": {"COKLAT": 9}}');
  perform pg_temp.same('a removed color takes its unworked card along, not the finished one', pg_temp.cards(),
    'Midi/COKLAT/9/done Midi/PINK/12/done/TES');

  delete from public.jahit_cards where batch_id = v_id;
  v_out := pg_temp.edit('{"Midi": {"ABU": 8, "BIRU": 8, "CREAM": 8}}');
  update public.jahit_cards set status = 'done' where batch_id = v_id and warna <> 'CREAM';
  perform public.rename_produk_warna('TES-B1', 'BIRU', 'NAVY');
  perform public.rename_produk_warna('TES-B1', 'CREAM', 'KREM');
  perform pg_temp.same('a renamed color is renamed on finished and open cards', pg_temp.cards(),
    'Midi/ABU/8/done Midi/KREM/8/belum_assign Midi/NAVY/8/done');
  v_out := pg_temp.edit('{"Midi": {"ABU": 8, "NAVY": 8, "KREM": 8}}');
  perform pg_temp.same('saving after a rename makes no new cards', jsonb_array_length(v_out -> 'inserted')::text, '0');
  insert into public.jahit_cards (batch_id, kode_produk, size, warna, qty) values (v_id, 'TES-B1', 'Midi', 'TOSCA', 1);
  perform public.rename_produk_warna('TES-B1', 'TOSCA', 'KREM');
  perform pg_temp.same('a rename to a color that has a card leaves both', pg_temp.cards(),
    'Midi/ABU/8/done Midi/KREM/8/belum_assign Midi/NAVY/8/done Midi/TOSCA/1/belum_assign');

  delete from public.jahit_cards where batch_id = v_id and warna = 'TOSCA';
  update public.jahit_cards set status = 'done' where batch_id = v_id;
  v_out := pg_temp.edit('{"Midi": {"A1": 8, "A2": 8, "A3": 8}}');
  perform pg_temp.same('several renamed colors of one amount get no double for finished cards', pg_temp.cards(),
    'Midi/ABU/8/done Midi/KREM/8/done Midi/NAVY/8/done');
  v_out := pg_temp.edit('{"Midi": {"A1": 8, "A2": 8, "A3": 8, "A4": 8}}');
  perform pg_temp.same('one color more than there were cards is not guessed', jsonb_array_length(v_out -> 'inserted')::text, '4');

  delete from public.jahit_cards where batch_id = v_id;
  v_out := pg_temp.edit('{"Midi": {"HIJAU": 5, "HITAM": 5, "KREM": 5, "UNGU": 5}}');
  update public.jahit_cards set karyawan_id = 'bbbbbbbb-0000-4000-8000-000000000009', karyawan_nama = 'TES'
  where batch_id = v_id and warna = 'HIJAU';
  update public.jahit_cards set status = 'ready_finishing', karyawan_nama = 'TES' where batch_id = v_id and warna = 'HITAM';
  insert into public.cmt_jahit_kirim (id, kirim_no, nama_vendor, kode_produk, size, warna, qty, tanggal_kirim)
  values ('bbbbbbbb-0000-4000-8000-000000000050', 'TES', 'TES', 'TES-B1', 'Midi', 'KREM', 5, '1999-01-01');
  update public.jahit_cards set cmt_jahit_kirim_id = 'bbbbbbbb-0000-4000-8000-000000000050'
  where batch_id = v_id and warna = 'KREM';
  v_out := pg_temp.edit('{"Midi": {"PUTIH": 1}}');
  perform pg_temp.same('cards held by a sewer, handed in, or at a vendor stay', pg_temp.cards(),
    'Midi/HIJAU/5/belum_assign/TES Midi/HITAM/5/ready_finishing/TES Midi/KREM/5/belum_assign Midi/PUTIH/1/belum_assign');
  v_out := pg_temp.edit('{"Midi": {"KREM": 7}, "Gamis": {"HITAM": 8}}');
  perform pg_temp.same('a handed in card moves but keeps its counted amount', pg_temp.cards(),
    'Gamis/HITAM/5/ready_finishing/TES Midi/HIJAU/5/belum_assign/TES Midi/KREM/7/belum_assign');
  perform pg_temp.same('a changed vendor card is reported', v_out ->> 'resyncKirimIds',
    '["bbbbbbbb-0000-4000-8000-000000000050"]');
  v_out := pg_temp.edit('{"Gamis": {"HITAM": 8, "KREM": 7}}');
  perform pg_temp.same('a vendor card stands for its pieces in another size', pg_temp.cards(),
    'Gamis/HITAM/5/ready_finishing/TES Midi/HIJAU/5/belum_assign/TES Midi/KREM/7/belum_assign');

  insert into public.produksi_batch (batch_no, kode_produk, tanggal_produksi, total_kain, sizes)
  values ('TES2', 'TES-B1', '1999-01-02', 3, pg_temp.sizes('{"Gamis": {"KREM": 3}}'));
  update public.expected_stok set baseline_at = now() where kode = 'TES-B1' and warna = 'HITAM';
  v_out := pg_temp.edit('{"Midi": {"BIRU": 2}}');
  perform pg_temp.same('a target stays for another batch, and one with a stock count drops to 0',
    pg_temp.targets(), 'Gamis/HITAM/0 Gamis/KREM/7 Midi/BIRU/2');
  delete from public.jahit_cards where batch_id = v_id;
  update public.produksi_batch set created_at = '2026-09-11 23:59+07' where id = v_id;
  v_out := pg_temp.edit('{"Midi": {"BIRU": 2, "HITAM": 3}}');
  perform pg_temp.same('a batch from before the cards gets none', pg_temp.cards(), '');
  perform pg_temp.same('and reports none', v_out ->> 'inserted', '[]');
  insert into public.jahit_cards (batch_id, kode_produk, size, warna, qty) values (v_id, 'TES-B1', 'Midi', 'BIRU', 2);
  v_out := pg_temp.edit('{"Midi": {"BIRU": 2, "HITAM": 3}}');
  perform pg_temp.same('an old batch that has cards still gets the missing one', pg_temp.cards(),
    'Midi/BIRU/2/belum_assign Midi/HITAM/3/belum_assign');
  delete from public.jahit_cards where batch_id = v_id;
  update public.produksi_batch set created_at = '2026-09-12 00:00+07', tanggal_produksi = '2026-08-01' where id = v_id;
  v_out := pg_temp.edit('{"Midi": {"BIRU": 2}}');
  perform pg_temp.same('a batch made since then gets cards, whatever its cutting date', pg_temp.cards(), 'Midi/BIRU/2/belum_assign');
  perform pg_temp.same('nothing happens without sizes',
    public.sync_batch_jahit_cards(v_id, 'TES-B1', '[]') ->> 'removed', '0');
end $$;

rollback;
