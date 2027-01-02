-- Shared by the stock checks in this folder, which include it. Bodies are checked when used, because
-- finishing-decides-stock.sql also runs on a database without batch_stock.

set check_function_bodies = off;

create function pg_temp.same(p_name text, p_got text, p_want text) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'WRONG, %: got % instead of %', p_name, p_got, p_want;
  end if;
  raise notice 'ok: %', p_name;
end $$;

-- '{"Midi": {"HITAM": 9}}' as the sizes column has it.
create function pg_temp.sizes(p jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('size', s.key, 'warna',
    (select jsonb_agg(jsonb_build_object('warna', w.key, 'qty', w.value)) from jsonb_each(s.value) w))), '[]')
  from jsonb_each(p) s
$$;

create function pg_temp.cut(p_kode text, p jsonb, p_no text default 'TES') returns uuid language plpgsql as $$
declare v_id uuid;
begin
  v_id := (public.create_produksi_batch(p_kode, null, '[]', '{}', 0, p_no || p_kode, '1999-01-01', 1, pg_temp.sizes(p),
    '[]', null, 0, null, 0, null, null) ->> 'id')::uuid;
  perform public.sync_batch_jahit_cards(v_id, p_kode, pg_temp.sizes(p));
  return v_id;
end $$;

create function pg_temp.edit(p_id uuid, p jsonb, p_kode text default null) returns void language plpgsql as $$
declare v_kode text;
begin
  select kode_produk into v_kode from public.produksi_batch where id = p_id;
  perform public.update_produksi_batch(p_id, v_kode, coalesce(p_kode, v_kode), '1999-01-01', 1, pg_temp.sizes(p),
    '[]', 'TES' || v_kode, null, 0, null, null, '[]', '{}');
  perform public.sync_batch_jahit_cards(p_id, coalesce(p_kode, v_kode), pg_temp.sizes(p));
end $$;

-- 'size/color/gudang+elsewhere (unchecked)'
create function pg_temp.stok(p_kode text) returns text language sql as $$
  select coalesce(string_agg(format('%s/%s/%s%s%s', w.size, w.warna, w.gudang,
      case when w.cideng + w.tegalgubug + w.ngorder > 0 then '+' || (w.cideng + w.tegalgubug + w.ngorder) end,
      (select '(' || sum(s.unchecked) || ')' from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
       where b.kode_produk = p_kode and s.size = w.size and s.warna = w.warna having sum(s.unchecked) > 0)),
    ' ' order by w.size, w.warna), '')
  from public.stok_warna w where w.kode = p_kode and w.gudang + w.cideng + w.tegalgubug + w.ngorder > 0
$$;

create function pg_temp.kirim(p_kode text, p_warna text, p_qty integer, p_from text default 'gudang', p_to text default 'cideng', p_aggregate boolean default false)
returns uuid language plpgsql as $$
declare v_id uuid;
begin
  insert into public.transfers (transfer_no, from_location, to_location, items)
  values ('TES' || random(), p_from, p_to, jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('kode', p_kode, 'size', 'Midi', 'warna', p_warna,
    'qty', p_qty, 'aggregate', case when p_aggregate then true end)))) returning id into v_id;
  return v_id;
end $$;

create function pg_temp.jual(p_kode text, p_warna text, p_qty integer, p_loc text default 'gudang') returns uuid language sql as $$
  select (public.create_sale_with_stok(jsonb_build_object('date', '1999-01-05', 'location', p_loc, 'total', 0,
    'items', jsonb_build_array(jsonb_build_object('kode', p_kode, 'size', 'Midi', 'qty', p_qty, 'harga', 1,
      'warna', jsonb_build_array(jsonb_build_object('nama', p_warna, 'qty', p_qty)))),
    'stok_adjustments', jsonb_build_array(jsonb_build_object('kode', p_kode, 'size', 'Midi', 'warna', p_warna,
      'location', p_loc, 'delta', -p_qty)))) ->> 'id')::uuid
$$;

create function pg_temp.finishing(p_kode text, p_qty integer) returns uuid language plpgsql as $$
declare v_week uuid; v_id uuid;
begin
  insert into public.gajian_minggu (tanggal_sabtu) values (date '1999-01-02' + (random() * 100000)::integer) returning id into v_week;
  insert into public.gaji_finishing (gajian_id, items)
  values (v_week, jsonb_build_array(jsonb_build_object('kode_produk', p_kode, 'jumlah', p_qty))) returning id into v_id;
  return v_id;
end $$;

-- Rows as the screen sends them: '{"PINK": 10}' for that color's card, '{"PINK": "10"}' for a row typed by hand.
create function pg_temp.masuk(p_id uuid, p_kode text, p_rows jsonb, p_add integer default 0) returns text language plpgsql as $$
begin
  return public.apply_finishing_stock_intake(p_id, (
    select jsonb_agg(jsonb_build_object('kode', p_kode, 'size', 'Midi', 'warna', key, 'qtyKartu', (value #>> '{}')::integer,
      'qtyDitambahkan', p_add,
      'cardId', case when jsonb_typeof(value) = 'number' then
        (select id from public.jahit_cards c where c.kode_produk = p_kode and c.size = 'Midi' and c.warna = key
         and not exists (select 1 from public.stok_masuk_log l where l.jahit_card_id = c.id) limit 1) end))
    from jsonb_each(p_rows)))::text;
exception when raise_exception then return sqlerrm;
end $$;
