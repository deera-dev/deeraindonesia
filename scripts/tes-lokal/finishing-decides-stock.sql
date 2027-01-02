-- Checks that "Masukkan ke Stok Gudang" goes by production and finishing.
-- Run on the local test database only, with and without 20270101_production_fills_stock.sql:
-- psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/finishing-decides-stock.sql
-- Everything is rolled back at the end.

begin;

\ir stock-helpers.sql

create function pg_temp.old(p_kode text, p jsonb) returns uuid language plpgsql security definer as $$
declare v_id uuid;
begin
  if to_regclass('public.batch_stock') is not null then
    alter table public.produksi_batch alter column stock_on_save set default false;
  end if;
  v_id := pg_temp.cut(p_kode, p);
  if to_regclass('public.batch_stock') is not null then
    alter table public.produksi_batch alter column stock_on_save set default true;
  end if;
  return v_id;
end $$;
create function pg_temp.put(p_kode text, p_warna text, p_gudang integer, p_cideng integer default 0) returns void language sql as $$
  insert into public.stok_warna (kode, size, warna, gudang, cideng) values (p_kode, 'Midi', p_warna, p_gudang, p_cideng)
  on conflict (kode, size, warna) do update set gudang = excluded.gudang, cideng = excluded.cideng
$$;
create function pg_temp.now(p_kode text) returns text language sql as $$
  select coalesce(string_agg(w.warna || w.gudang || case when w.cideng > 0 then '+' || w.cideng else '' end, ' ' order by w.warna), '')
  from public.stok_warna w where w.kode = p_kode and w.gudang + w.cideng > 0
$$;
-- '{"PINK": 2}' as the function takes it.
create function pg_temp.list(p jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('size', 'Midi', 'warna', key, 'qty', value)), '[]') from jsonb_each(coalesce(p, '{}'))
$$;
create function pg_temp.settle(p_fin uuid, p_kode text, p_gudang jsonb, p_reject jsonb default null, p_later jsonb default null, p_stamp text default null)
returns text language plpgsql as $$
begin
  return public.settle_finishing_stock(p_fin, jsonb_build_array(jsonb_build_object('kode', p_kode,
    'stamp', coalesce(p_stamp, public.get_finishing_stock(array[p_kode], p_fin) -> p_kode ->> 'stamp'),
    'gudang', pg_temp.list(p_gudang), 'reject', pg_temp.list(p_reject), 'later', pg_temp.list(p_later))))::text;
exception when raise_exception then return sqlerrm;
end $$;

insert into auth.users (id) values ('aaaaaaaa-0000-4000-8000-000000000001') on conflict do nothing;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', true);
do $$ begin execute format('grant usage on schema %s to authenticated', pg_my_temp_schema()::regnamespace); end $$;
set local role authenticated;

do $$
declare v_fin uuid; v_fin2 uuid; v_stamp text; v_facts jsonb; v_id uuid;
begin
  -- D-132-JTB as it stood: 20 finished, 3 out, one color recorded 2 too high.
  perform pg_temp.old('TES-F1', '{"Midi": {"HITAM": 8, "KREM": 5, "MERAH": 7}}');
  perform pg_temp.put('TES-F1', 'MERAH', 6); perform pg_temp.put('TES-F1', 'KREM', 7); perform pg_temp.put('TES-F1', 'HITAM', 6);
  perform pg_temp.jual('TES-F1', 'MERAH', 1); perform pg_temp.jual('TES-F1', 'KREM', 1); perform pg_temp.jual('TES-F1', 'HITAM', 1);
  v_fin := pg_temp.finishing('TES-F1', 20);
  v_facts := public.get_finishing_stock(array['TES-F1'], v_fin) -> 'TES-F1';
  perform pg_temp.same('reads production, finishing, out and stock', v_facts ->> 'finished' || ' ' || (v_facts -> 'rows' -> 1)::text,
    '20 ' || '{"cut": 5, "out": 1, "size": "Midi", "other": 0, "warna": "KREM", "gudang": 6, "reject": 0, "recorded": 0}'::jsonb::text);
  perform pg_temp.same('refuses more than is left', pg_temp.settle(v_fin, 'TES-F1', '{"MERAH": 7, "HITAM": 7}'),
    'TES-F1: stoknya jadi 20 pcs, padahal finishing 20 pcs dikurangi yang keluar 3 pcs.');
  perform pg_temp.same('a refused code changes nothing', pg_temp.now('TES-F1'), 'HITAM5 KREM6 MERAH5');
  perform pg_temp.same('Gudang follows finishing', pg_temp.settle(v_fin, 'TES-F1', '{"MERAH": 6, "KREM": 4, "HITAM": 7}'), '{"dikurangi": 2, "ditambahkan": 3}');
  perform pg_temp.same('17 left', pg_temp.now('TES-F1'), 'HITAM7 KREM4 MERAH6');
  perform pg_temp.same('every card is remembered', (select count(*)::text from public.stok_masuk_log where kode = 'TES-F1'), '3');
  perform pg_temp.same('unpaid cards stay unpaid', (select string_agg(distinct status, ',') from public.jahit_cards where kode_produk = 'TES-F1'), 'belum_assign');
  perform pg_temp.same('pressed twice: nothing more', pg_temp.settle(v_fin, 'TES-F1', '{}'), '{"dikurangi": 0, "ditambahkan": 0}');
  perform pg_temp.same('and no second line per card', (select count(*)::text from public.stok_masuk_log where kode = 'TES-F1'), '3');
  perform pg_temp.same('history says what moved', (select snapshot ->> 'moved' from public.product_history where kode = 'TES-F1' and action = 'stok-masuk-finishing'),
    '[{"qty": 2, "size": "Midi", "warna": "HITAM"}, {"qty": -2, "size": "Midi", "warna": "KREM"}, {"qty": 1, "size": "Midi", "warna": "MERAH"}]');

  -- Old numbers on the screen
  v_stamp := public.get_finishing_stock(array['TES-F1'], v_fin) -> 'TES-F1' ->> 'stamp';
  perform pg_temp.jual('TES-F1', 'MERAH', 1);
  perform pg_temp.same('a sale in between: asks to look again', pg_temp.settle(v_fin, 'TES-F1', '{}', null, null, v_stamp),
    'TES-F1: angkanya baru saja berubah. Tutup layar ini, buka lagi, terus cek sebelum disimpan.');

  -- Rejects, over two weeks and two people
  perform pg_temp.old('TES-F2', '{"Midi": {"PINK": 20, "ABU": 20}}');
  v_fin := pg_temp.finishing('TES-F2', 20);
  perform pg_temp.same('a shortage needs a color', pg_temp.settle(v_fin, 'TES-F2', '{"PINK": 20}'), 'TES-F2: jumlah yang kurang belum pas dengan selisih produksi dan finishing.');
  perform pg_temp.same('not more than was cut in a color', pg_temp.settle(v_fin, 'TES-F2', '{"PINK": 19, "ABU": 1}', '{"ABU": 21, "PINK": -1}'),
    'TES-F2: jumlah yang kurang belum pas dengan selisih produksi dan finishing.');
  perform pg_temp.same('the rest comes later', pg_temp.settle(v_fin, 'TES-F2', '{"PINK": 20}', null, '{"ABU": 20}') || pg_temp.now('TES-F2'), '{"dikurangi": 0, "ditambahkan": 20}PINK20');
  perform pg_temp.same('only the finished color is done', (select string_agg(warna, ',') from public.stok_masuk_log where kode = 'TES-F2'), 'PINK');
  v_fin2 := pg_temp.finishing('TES-F2', 18);
  perform pg_temp.same('all weeks count', pg_temp.settle(v_fin2, 'TES-F2', '{"ABU": 18}', '{"ABU": 2}') || pg_temp.now('TES-F2'), '{"dikurangi": 0, "ditambahkan": 18}ABU18 PINK20');
  perform pg_temp.same('rejects are remembered', (select string_agg(warna || qty, ',') from public.finishing_reject where kode = 'TES-F2'), 'ABU2');
  perform pg_temp.finishing('TES-F2', 2);
  perform pg_temp.same('finished after all', pg_temp.settle(v_fin2, 'TES-F2', '{"ABU": 20}'), '{"dikurangi": 0, "ditambahkan": 2}');
  perform pg_temp.same('so nothing is rejected anymore', (select count(*)::text from public.finishing_reject where kode = 'TES-F2'), '0');

  -- Other places
  perform pg_temp.old('TES-F3', '{"Midi": {"PINK": 10, "ABU": 10}}');
  perform pg_temp.put('TES-F3', 'PINK', 0, 12); perform pg_temp.put('TES-F3', 'ABU', 10);
  v_fin := pg_temp.finishing('TES-F3', 20);
  perform pg_temp.same('too many at a market may stay, but nothing grows', pg_temp.settle(v_fin, 'TES-F3', '{"PINK": 1}'),
    'TES-F3: stoknya jadi 23 pcs, padahal finishing 20 pcs dikurangi yang keluar 0 pcs.');
  perform pg_temp.same('settled as it is', pg_temp.settle(v_fin, 'TES-F3', '{}') || pg_temp.now('TES-F3'), '{"dikurangi": 0, "ditambahkan": 0}ABU10 PINK0+12');

  -- A count after finishing
  perform pg_temp.same('no count', public.get_finishing_stock(array['TES-F3'], v_fin) -> 'TES-F3' ->> 'counted', null);
  update public.gaji_finishing set created_at = now() - interval '1 hour' where id = v_fin;
  insert into public.stok_opname_counted (location, kode, checked_at) values ('gudang', 'TES-F3', now());
  perform pg_temp.same('a newer count is reported', public.get_finishing_stock(array['TES-F3'], v_fin) -> 'TES-F3' ->> 'counted', 'after');

  -- No production record, and a vendor
  perform pg_temp.same('no production record', pg_temp.settle(v_fin, 'TES-NONE', '{"PINK": 1}'), 'TES-NONE: tidak ada di catatan produksi, jadi stoknya belum bisa dihitung.');
  perform pg_temp.old('TES-F4', '{"Midi": {"PINK": 6}}');
  insert into public.cmt_jahit_kirim (kirim_no, nama_vendor, kode_produk, size, warna, qty, qty_setor, harga_upah, status, tanggal_kirim)
  values ('TES', 'V', 'TES-F4', 'Midi', 'PINK', 6, 6, 1, 'setor', '1999-01-01') returning id into v_id;
  update public.jahit_cards set cmt_jahit_kirim_id = v_id where kode_produk = 'TES-F4';
  v_fin := pg_temp.finishing('TES-F4', 6);
  perform pg_temp.same('goods sewn by a vendor', pg_temp.settle(v_fin, 'TES-F4', '{"PINK": 6}'), '{"dikurangi": 0, "ditambahkan": 6}');
  perform pg_temp.same('are marked as taken in', (select status from public.cmt_jahit_kirim where id = v_id)
    || (select count(*) from public.stok_masuk_log where cmt_jahit_kirim_id = v_id), 'selesai1');

  -- Put in with the screen from before, the week locked after that: nothing is added twice
  perform pg_temp.old('TES-F6', '{"Midi": {"PINK": 12, "ABU": 8}}');
  perform pg_temp.jual('TES-F6', 'PINK', 1);
  v_fin := pg_temp.finishing('TES-F6', 20);
  perform pg_temp.same('the old screen still works', pg_temp.masuk(v_fin, 'TES-F6', '{"PINK": 12}', 12) || ' ' || pg_temp.masuk(v_fin, 'TES-F6', '{"ABU": 8}', 8), '1 1');
  v_id := pg_temp.finishing('TES-F7', 5);
  perform pg_temp.old('TES-F7', '{"Midi": {"PINK": 5}}');
  update public.gajian_minggu set status = 'final'
  where id in (select gajian_id from public.gaji_finishing where id in (v_fin, v_id));
  v_facts := public.get_finishing_stock(array['TES-F6'], v_fin) -> 'TES-F6';
  perform pg_temp.same('a code that is in already', (select sum((r ->> 'gudang')::integer + (r ->> 'out')::integer)::text from jsonb_array_elements(v_facts -> 'rows') r), '20');
  perform pg_temp.same('can''t be added again', pg_temp.settle(v_fin, 'TES-F6', '{"PINK": 23}'), 'TES-F6: stoknya jadi 31 pcs, padahal finishing 20 pcs dikurangi yang keluar 1 pcs.');
  perform pg_temp.same('stays as it is', pg_temp.settle(v_fin, 'TES-F6', '{}') || pg_temp.now('TES-F6'), '{"dikurangi": 0, "ditambahkan": 0}ABU8 PINK11');
  perform pg_temp.same('works in a locked week', pg_temp.settle(v_id, 'TES-F7', '{"PINK": 5}'), '{"dikurangi": 0, "ditambahkan": 5}');

  -- A new batch, in Gudang since it was cut
  if to_regclass('public.batch_stock') is not null then
    perform pg_temp.cut('TES-F5', '{"Midi": {"PINK": 20, "ABU": 20}}');
    perform pg_temp.jual('TES-F5', 'PINK', 5);
    v_fin := pg_temp.finishing('TES-F5', 38);
    perform pg_temp.same('a new batch: only rejects leave', pg_temp.settle(v_fin, 'TES-F5', '{"PINK": 13}', '{"PINK": 2}') || pg_temp.stok('TES-F5'),
      '{"dikurangi": 2, "ditambahkan": 0}Midi/ABU/20 Midi/PINK/13');
    perform pg_temp.same('and is checked', (select string_agg(warna || in_stock || '/' || unchecked, ' ' order by warna) from public.batch_stock s
      join public.produksi_batch b on b.id = s.batch_id where b.kode_produk = 'TES-F5'), 'ABU20/0 PINK18/0');
  end if;

  insert into public.finishing_reject values ('TES-F2', 'Midi', 'ABU', 1);
  update public.products set kode = 'TES-F2B' where kode = 'TES-F2';
  perform pg_temp.same('a renamed code keeps its rejects', (select string_agg(kode, ',') from public.finishing_reject where warna = 'ABU'), 'TES-F2B');
  perform public.delete_product_cascade('TES-F1', 'produk');
end $$;

rollback;
