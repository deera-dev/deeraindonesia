-- Checks what "Masukkan ke Stok Gudang" puts into stock, and what it refuses.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/finishing-stock.sql
-- Everything is rolled back at the end.

begin;

-- These are the rules for batches from before saving one filled Gudang by itself. The new ones are in
-- production-fills-stock.sql.
alter table public.produksi_batch alter column stock_on_save set default false;

create function pg_temp.same(p_name text, p_got text, p_want text) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'WRONG, %: got % instead of %', p_name, p_got, p_want;
  end if;
  raise notice 'ok: %', p_name;
end $$;

-- A code cut in Midi, one card per color, and a week in which p_finished pieces were finished.
create function pg_temp.kode(p_kode text, p_colors jsonb, p_finished integer) returns uuid language plpgsql as $$
declare v_batch uuid; v_week uuid; v_id uuid;
begin
  insert into public.products (kode) values (p_kode);
  insert into public.produksi_batch (batch_no, kode_produk, tanggal_produksi, sizes)
  values ('TES-' || p_kode, p_kode, '1999-01-01', jsonb_build_array(jsonb_build_object('size', 'Midi', 'warna',
    (select jsonb_agg(jsonb_build_object('warna', key, 'qty', value)) from jsonb_each(p_colors)))))
  returning id into v_batch;
  insert into public.jahit_cards (batch_id, kode_produk, size, warna, qty, status)
  select v_batch, p_kode, 'Midi', key, value::integer, 'ready_finishing' from jsonb_each_text(p_colors);
  insert into public.gajian_minggu (tanggal_sabtu) values (date '1999-01-02' + (random() * 100000)::integer) returning id into v_week;
  insert into public.gaji_finishing (gajian_id, items)
  values (v_week, jsonb_build_array(jsonb_build_object('kode_produk', p_kode, 'jumlah', p_finished))) returning id into v_id;
  return v_id;
end $$;

-- Rows as the screen sends them: '{"PINK": 10}' for that color's card, '{"PINK": "10"}' for a row typed by hand.
create function pg_temp.masuk(p_id uuid, p_kode text, p_rows jsonb, p_add integer default null) returns text language plpgsql as $$
begin
  return public.apply_finishing_stock_intake(p_id, (
    select jsonb_agg(jsonb_build_object('kode', p_kode, 'size', 'Midi', 'warna', key, 'qtyKartu', (value #>> '{}')::integer,
      'qtyDitambahkan', coalesce(p_add, (value #>> '{}')::integer),
      'cardId', case when jsonb_typeof(value) = 'number' then
        (select id from public.jahit_cards c where c.kode_produk = p_kode and c.size = 'Midi' and c.warna = key) end))
    from jsonb_each(p_rows)))::text;
exception when raise_exception then return sqlerrm;
end $$;

create function pg_temp.stok(p_kode text) returns text language sql as $$
  select coalesce(string_agg(format('%s/%s/%s', size, warna, gudang + cideng + tegalgubug + ngorder), ' ' order by size, warna), '')
  from public.stok_warna where kode = p_kode and gudang + cideng + tegalgubug + ngorder > 0
$$;

create function pg_temp.jual(p_kode text, p_warna text, p_qty integer) returns void language sql as $$
  insert into public.sales (type, items) values ('sale', jsonb_build_array(jsonb_build_object('kode', p_kode, 'size', 'Midi',
    'qty', p_qty, 'warna', jsonb_build_array(jsonb_build_object('nama', p_warna, 'qty', p_qty)))))
$$;

do $$
declare
  v_id uuid;
  v_id2 uuid;
begin
  v_id := pg_temp.kode('TES-S1', '{"PINK": 10, "ABU": 9}', 19);
  perform pg_temp.same('all pieces go in', pg_temp.masuk(v_id, 'TES-S1', '{"PINK": 10, "ABU": 9}'), '2');
  perform pg_temp.same('and are in stock', pg_temp.stok('TES-S1'), 'Midi/ABU/9 Midi/PINK/10');
  perform pg_temp.same('a second press adds nothing', pg_temp.masuk(v_id, 'TES-S1', '{"PINK": 10, "ABU": 9}'), '0');
  update public.stok_warna set gudang = 7 where kode = 'TES-S1' and warna = 'PINK';
  perform pg_temp.same('nor after a stock count took broken pieces out', pg_temp.masuk(v_id, 'TES-S1', '{"PINK": 10}'), '0');
  perform pg_temp.same('so the count stands', pg_temp.stok('TES-S1'), 'Midi/ABU/9 Midi/PINK/7');

  v_id := pg_temp.kode('TES-S2', '{"PINK": 10, "ABU": 9}', 10);
  perform pg_temp.same('more than was finished this week is refused', pg_temp.masuk(v_id, 'TES-S2', '{"PINK": 10, "ABU": 9}'),
    'TES-S2: yang dimasukkan 19 pcs, padahal yang difinishing 10 pcs. Hapus atau kurangi baris yang lebih.');
  perform pg_temp.same('and nothing went in', pg_temp.stok('TES-S2'), '');
  perform pg_temp.same('the finished part goes in', pg_temp.masuk(v_id, 'TES-S2', '{"PINK": 10}'), '1');
  insert into public.gaji_finishing (items) values ('[{"kode_produk": "TES-S2", "jumlah": "9"}]') returning id into v_id2;
  perform pg_temp.same('the rest goes in with next week', pg_temp.masuk(v_id2, 'TES-S2', '{"ABU": 9}'), '1');
  perform pg_temp.same('both weeks are in stock', pg_temp.stok('TES-S2'), 'Midi/ABU/9 Midi/PINK/10');

  v_id := pg_temp.kode('TES-S3', '{"PINK": 10}', 10);
  perform pg_temp.same('broken pieces stay out', pg_temp.masuk(v_id, 'TES-S3', '{"PINK": 8}'), '1');
  perform pg_temp.same('only the good ones are in stock', pg_temp.stok('TES-S3'), 'Midi/PINK/8');

  v_id := pg_temp.kode('TES-S4', '{"PINK": 10}', 10);
  perform pg_temp.jual('TES-S4', 'PINK', 10);
  perform pg_temp.same('a sold-out code gets nothing', pg_temp.masuk(v_id, 'TES-S4', '{"PINK": 10}'), '0');
  perform pg_temp.same('its card is remembered but keeps its place on the board',
    (select c.status || ' ' || l.qty_ditambahkan from public.jahit_cards c join public.stok_masuk_log l on l.jahit_card_id = c.id
     where c.kode_produk = 'TES-S4'), 'ready_finishing 0');

  v_id := pg_temp.kode('TES-S5', '{"PINK": 10}', 10);
  perform pg_temp.jual('TES-S5', 'PINK', 3);
  insert into public.keep_orders (status, items) values
    ('terkirim', '[{"kode": "TES-S5", "size": "Midi", "qty": 2, "warna": [{"nama": "PINK", "qty": 2}]}]'),
    ('aktif', '[{"kode": "TES-S5", "size": "Midi", "qty": 4, "warna": [{"nama": "PINK", "qty": 4}]}]');
  perform pg_temp.same('sold and sent pieces are not added again', pg_temp.masuk(v_id, 'TES-S5', '{"PINK": 10}', 7), '1');
  perform pg_temp.same('five are left to add', pg_temp.stok('TES-S5'), 'Midi/PINK/5');

  v_id := pg_temp.kode('TES-S6', '{"PINK": 10, "ABU": 10}', 20);
  insert into public.stok_warna (kode, size, warna, gudang) values ('TES-S6', 'Midi', '_', 15);
  perform pg_temp.same('stock without a color counts for the code', pg_temp.masuk(v_id, 'TES-S6', '{"PINK": 10, "ABU": 10}'),
    'TES-S6: 15 pcs sudah ada di stok, terjual, atau dikirim. Kalau ditambah 20 pcs, jadinya lebih 15 pcs dari yang difinishing.');
  perform pg_temp.same('and stays as it was', pg_temp.stok('TES-S6'), 'Midi/_/15');

  v_id := pg_temp.kode('TES-S7', '{"PINK": 10}', 25);
  perform pg_temp.same('finishing entered too high does not open the door', pg_temp.masuk(v_id, 'TES-S7', '{"PINK": "20"}'),
    'TES-S7: 0 pcs sudah ada di stok, terjual, atau dikirim. Kalau ditambah 20 pcs, jadinya lebih 10 pcs dari yang difinishing.');
  perform pg_temp.same('a typed row goes in', pg_temp.masuk(v_id, 'TES-S7', '{"PINK": "10"}'), '1');
  perform pg_temp.same('and not twice', pg_temp.masuk(v_id, 'TES-S7', '{"PINK": "10"}'), '0');

  v_id := pg_temp.kode('TES-S8', '{"PINK": 5}', 5);
  perform pg_temp.same('a card set to 0 is not taken', pg_temp.masuk(v_id, 'TES-S8', '{"PINK": 0}'), '0');
  perform pg_temp.same('so it can still go in later', pg_temp.masuk(v_id, 'TES-S8', '{"PINK": 5}'), '1');
  perform pg_temp.same('no rows is fine', public.apply_finishing_stock_intake(v_id, null)::text, '0');
end $$;

rollback;
