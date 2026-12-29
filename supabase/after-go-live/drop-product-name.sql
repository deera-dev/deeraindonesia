-- Hapus nama produk dari database. JANGAN dijalankan sebelum semua ini beres:
--   1. Versi refactor sudah live di Catalog, Admin, POS, Finance dan Studio.
--   2. Edge function versi tanpa nama produk sudah di-deploy semua.
--   3. Semua HP dan laptop sudah memakai versi baru, karena app lama masih membaca nama produk.
--   4. Backup database terbaru sudah ada (docs/operations/backup-database.md).
--   5. Denny sudah bilang ya untuk langkah ini.
-- Semua nama disalin dulu ke skema deera_backup. Kalau satu langkah gagal, semuanya batal.
-- Undo: undo-drop-product-name.sql
begin;

set local lock_timeout = '5s';

do $$
begin
  if to_regclass('deera_backup.product_name') is not null then
    raise exception 'Backup nama produk sudah ada. Skrip ini sudah pernah dijalankan.';
  end if;
  if to_regprocedure('public.save_product(boolean, text, text, text, text, text, jsonb, text, jsonb, integer, text[], jsonb)') is null
    or to_regprocedure('public.create_produksi_batch(text, text, jsonb, text[], integer, text, date, integer, jsonb, jsonb, jsonb, integer, text, integer, uuid, text)') is null
    or to_regprocedure('public.update_produksi_batch(uuid, text, text, date, integer, jsonb, jsonb, text, text, integer, uuid, text, jsonb, text[])') is null
    or to_regprocedure('public.create_setoran_full(text, text, date, jsonb, integer, text)') is null then
    raise exception 'Jalankan dulu 20261231_save_without_product_name.sql.';
  end if;
end;
$$;

lock table public.products, public.produksi_batch, public.jahit_cards, public.cmt_jahit_kirim,
  public.cmt_setoran_full, public.gaji_qc, public.sampel_kiriman_item in access exclusive mode;

create schema if not exists deera_backup;
revoke all on schema deera_backup from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema deera_backup from anon, authenticated';
  end if;
end;
$$;

create table deera_backup.product_name (
  table_name text not null,
  row_id uuid not null,
  kode text,
  nama text,
  saved_at timestamptz not null default now(),
  primary key (table_name, row_id)
);

insert into deera_backup.product_name (table_name, row_id, kode, nama)
select 'products', id, kode, nama from public.products
union all select 'produksi_batch', id, kode_produk, nama_produk from public.produksi_batch
union all select 'jahit_cards', id, kode_produk, nama_produk from public.jahit_cards
union all select 'cmt_jahit_kirim', id, kode_produk, nama_produk from public.cmt_jahit_kirim
union all select 'cmt_setoran_full', id, kode_produk, nama_produk from public.cmt_setoran_full
union all select 'gaji_qc', id, kode_produk, nama_produk from public.gaji_qc
union all select 'sampel_kiriman_item', id, kode, nama from public.sampel_kiriman_item;

create table deera_backup.product_name_object (
  position integer generated always as identity primary key,
  name text not null,
  definition text not null
);

insert into deera_backup.product_name_object (name, definition)
select sig, pg_get_functiondef(to_regprocedure(sig))
from unnest(array[
    'public.save_product(boolean, text, text, text, text, text, text, jsonb, text, jsonb, integer, text[], jsonb)',
    'public.create_produksi_batch(text, text, text, jsonb, text[], integer, text, date, integer, jsonb, jsonb, jsonb, integer, text, integer, uuid, text)',
    'public.update_produksi_batch(uuid, text, text, text, date, integer, jsonb, jsonb, text, text, integer, uuid, text, jsonb, text[])',
    'public.create_setoran_full(text, text, text, date, jsonb, integer, text)',
    'public.create_kirim_cmt_jahit(text, text, date, date, integer, text, jsonb)',
    'public.delete_product_cascade(text, text)',
    'public.save_stok_opname(jsonb)',
    'public.create_kiriman(uuid, date, text, jsonb)',
    'public.analytics_overview(date, date, text, text)',
    'public.analytics_trend(date, date, text, text, text)',
    'public.analytics_forecast(date, date, text, text, text, numeric, integer, integer)',
    'public.analytics_production(date, date, text)'
  ]) with ordinality as s(sig, ord)
where to_regprocedure(sig) is not null
order by ord;

insert into deera_backup.product_name_object (name, definition)
values ('public.products_public', pg_get_viewdef('public.products_public'::regclass, true));

alter table deera_backup.product_name enable row level security;
alter table deera_backup.product_name_object enable row level security;

drop function if exists public.save_product(boolean, text, text, text, text, text, text, jsonb, text, jsonb, integer, text[], jsonb);
drop function if exists public.create_produksi_batch(text, text, text, jsonb, text[], integer, text, date, integer, jsonb, jsonb, jsonb, integer, text, integer, uuid, text);
drop function if exists public.update_produksi_batch(uuid, text, text, text, date, integer, jsonb, jsonb, text, text, integer, uuid, text, jsonb, text[]);
drop function if exists public.create_setoran_full(text, text, text, date, jsonb, integer, text);

drop trigger if exists fill_product_nama_from_kode on public.products;
drop function if exists public.fill_product_nama_from_kode();

create or replace function public.create_kirim_cmt_jahit(
  p_kirim_no text,
  p_nama_vendor text,
  p_tanggal_kirim date,
  p_estimasi_selesai date,
  p_harga_upah integer,
  p_catatan text,
  p_groups jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_group jsonb;
  v_card_ids uuid[];
  v_inserted_id uuid;
  v_total_qty integer := 0;
begin
  if p_nama_vendor is null or btrim(p_nama_vendor) = '' then
    raise exception 'Nama vendor wajib diisi.';
  end if;
  if coalesce(jsonb_array_length(p_groups), 0) = 0 then
    raise exception 'Tambahkan minimal 1 produk.';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  for v_group in select * from jsonb_array_elements(p_groups)
  loop
    insert into public.cmt_jahit_kirim
      (kirim_no, nama_vendor, kode_produk, size, warna, qty,
       harga_upah, status, tanggal_kirim, estimasi_selesai, catatan,
       created_by, created_by_name)
    values
      (p_kirim_no, btrim(p_nama_vendor), v_group ->> 'kode_produk',
       v_group ->> 'size', coalesce(nullif(v_group ->> 'warna', ''), '_'),
       coalesce((v_group ->> 'qty')::integer, 0), coalesce(p_harga_upah, 0), 'dikirim',
       p_tanggal_kirim, p_estimasi_selesai, p_catatan, v_user_email, v_user_name)
    returning id into v_inserted_id;

    v_total_qty := v_total_qty + coalesce((v_group ->> 'qty')::integer, 0);

    select coalesce(array_agg(elem::uuid), '{}')
      into v_card_ids
    from jsonb_array_elements_text(coalesce(v_group -> 'cardIds', '[]'::jsonb)) elem;

    if coalesce(array_length(v_card_ids, 1), 0) > 0 then
      update public.jahit_cards
      set cmt_jahit_kirim_id = v_inserted_id
      where id = any(v_card_ids);
    end if;
  end loop;

  insert into public.product_history
    (action, category, kode, nama, snapshot, user_email, user_name)
  values
    ('cmt-jahit-kirim', 'produksi', p_kirim_no,
     btrim(p_nama_vendor) || ' · ' || v_total_qty::text || ' pcs',
     jsonb_build_object('kirim_no', p_kirim_no, 'nama_vendor', btrim(p_nama_vendor), 'groups', p_groups),
     v_user_email, v_user_name);

  return jsonb_build_object('kirim_no', p_kirim_no, 'total_qty', v_total_qty);
end;
$$;

create or replace function public.delete_product_cascade(p_kode text, p_sumber text default null)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
begin
  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  delete from public.produksi_batch where kode_produk = p_kode;
  delete from public.expected_stok where kode = p_kode;
  delete from public.hpp_template where kode_produk = p_kode;
  delete from public.stok_warna where kode = p_kode;
  delete from public.products where kode = p_kode;

  insert into public.product_history
    (action, category, kode, nama, snapshot, user_email, user_name)
  values
    ('hapus', 'produk', p_kode, p_kode,
     case when p_sumber is not null then jsonb_build_object('kode', p_kode, 'sumber', p_sumber) else null end,
     v_user_email, v_user_name);

  return jsonb_build_object('kode', p_kode);
end;
$$;

create or replace function public.save_stok_opname(p_rows jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_kode text;
begin
  if p_rows is null or jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('count', 0);
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  insert into public.stok_warna (kode, size, warna, gudang, cideng, tegalgubug, ngorder, updated_at)
  select
    r ->> 'kode', r ->> 'size', r ->> 'warna',
    coalesce(((r -> 'after') ->> 'gudang')::int, 0),
    coalesce(((r -> 'after') ->> 'cideng')::int, 0),
    coalesce(((r -> 'after') ->> 'tegalgubug')::int, 0),
    coalesce(((r -> 'after') ->> 'ngorder')::int, 0),
    now()
  from jsonb_array_elements(p_rows) r
  on conflict (kode, size, warna) do update set
    gudang = excluded.gudang,
    cideng = excluded.cideng,
    tegalgubug = excluded.tegalgubug,
    ngorder = excluded.ngorder,
    updated_at = excluded.updated_at;

  for v_kode in select distinct r ->> 'kode' from jsonb_array_elements(p_rows) r
  loop
    insert into public.product_history
      (action, category, kode, nama, snapshot, before_snapshot, user_email, user_name)
    select
      'stok-opname', 'stok', v_kode,
      v_kode,
      jsonb_build_object(
        'rows',
        jsonb_agg(
          jsonb_build_object('kode', r ->> 'kode', 'size', r ->> 'size', 'warna', r ->> 'warna')
            || (r -> 'after')
        )
      ),
      jsonb_build_object(
        'rows',
        jsonb_agg(
          jsonb_build_object('kode', r ->> 'kode', 'size', r ->> 'size', 'warna', r ->> 'warna')
            || (r -> 'before')
        )
      ),
      v_user_email, v_user_name
    from jsonb_array_elements(p_rows) r
    where r ->> 'kode' = v_kode;
  end loop;

  return jsonb_build_object('count', jsonb_array_length(p_rows));
end;
$$;

create or replace function public.create_kiriman(
  p_toko_id uuid,
  p_tanggal date,
  p_catatan text,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_kiriman public.sampel_kiriman%rowtype;
  v_item jsonb;
begin
  if p_toko_id is null then
    raise exception 'Toko wajib dipilih.';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'Pilih minimal satu produk untuk dikirim.';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  insert into public.sampel_kiriman (toko_id, tanggal, catatan, created_by_email, created_by_name)
  values (p_toko_id, coalesce(p_tanggal, current_date), p_catatan, v_user_email, v_user_name)
  returning * into v_kiriman;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    insert into public.sampel_kiriman_item (kiriman_id, toko_id, kode, status)
    values (v_kiriman.id, p_toko_id, v_item ->> 'kode', 'pending');
  end loop;

  return to_jsonb(v_kiriman);
end;
$$;

CREATE OR REPLACE FUNCTION public.analytics_overview(
  p_from     date,
  p_to       date,
  p_location text,
  p_kode     text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH filtered AS (
    SELECT sf.*
    FROM sales_flat(p_from, p_to) sf
    WHERE (p_location IS NULL OR sf.location = p_location)
      AND (p_kode IS NULL OR sf.kode = p_kode)
  ),
  kpi_base AS (
    SELECT
      COALESCE(SUM(revenue), 0) AS total_revenue,
      COALESCE(SUM(profit), 0)  AS total_profit,
      COALESCE(SUM(qty), 0)     AS total_qty,
      COUNT(DISTINCT sale_id) FILTER (WHERE type = 'sale') AS total_transaksi,
      COUNT(DISTINCT pelanggan_id) FILTER (WHERE pelanggan_id IS NOT NULL) AS total_customer
    FROM filtered
  ),
  produk_terlaris AS (
    SELECT f.kode, SUM(f.qty) AS value
    FROM filtered f
    GROUP BY f.kode
    ORDER BY value DESC
    LIMIT 1
  ),
  produk_profit AS (
    SELECT f.kode, SUM(f.profit) AS value
    FROM filtered f
    GROUP BY f.kode
    ORDER BY value DESC
    LIMIT 1
  ),
  pasar_terbaik AS (
    SELECT location, SUM(profit) AS value
    FROM filtered
    WHERE location IS NOT NULL
    GROUP BY location
    ORDER BY value DESC
    LIMIT 1
  ),
  customer_terbaik AS (
    SELECT f.pelanggan_id, pl.nama, SUM(f.revenue) AS value
    FROM filtered f
    JOIN pelanggan pl ON pl.id = f.pelanggan_id
    GROUP BY f.pelanggan_id, pl.nama
    ORDER BY value DESC
    LIMIT 1
  ),
  market_summary AS (
    SELECT location, SUM(revenue) AS revenue, SUM(profit) AS profit, SUM(qty) AS qty
    FROM filtered
    WHERE location IS NOT NULL
    GROUP BY location
  ),
  market_summary_json AS (
    SELECT jsonb_agg(
      jsonb_build_object('location', location, 'revenue', revenue, 'profit', profit, 'qty', qty)
      ORDER BY location
    ) AS arr
    FROM market_summary
  ),
  gran AS (
    SELECT CASE
      WHEN (p_to - p_from) <= 31  THEN 'day'
      WHEN (p_to - p_from) <= 180 THEN 'week'
      ELSE 'month'
    END AS g
  )
  SELECT jsonb_build_object(
    'kpi', jsonb_build_object(
      'totalRevenue', (SELECT total_revenue FROM kpi_base),
      'totalProfit', (SELECT total_profit FROM kpi_base),
      'totalQty', (SELECT total_qty FROM kpi_base),
      'totalTransaksi', (SELECT total_transaksi FROM kpi_base),
      'totalCustomer', (SELECT total_customer FROM kpi_base),
      'aov', CASE
        WHEN (SELECT total_transaksi FROM kpi_base) > 0
          THEN ROUND((SELECT total_revenue FROM kpi_base) / (SELECT total_transaksi FROM kpi_base))
        ELSE 0
      END
    ),
    'quickInsight', jsonb_build_object(
      'produkTerlaris', (SELECT jsonb_build_object('kode', kode, 'value', value) FROM produk_terlaris),
      'produkProfitTertinggi', (SELECT jsonb_build_object('kode', kode, 'value', value) FROM produk_profit),
      'pasarTerbaik', (SELECT jsonb_build_object('location', location, 'value', value) FROM pasar_terbaik),
      'customerTerbaik', (SELECT jsonb_build_object('pelangganId', pelanggan_id, 'nama', nama, 'value', value) FROM customer_terbaik)
    ),
    'marketSummary', COALESCE((SELECT arr FROM market_summary_json), '[]'::jsonb),
    'trend', analytics_trend(p_from, p_to, p_location, p_kode, (SELECT g FROM gran))
  );
$$;

CREATE OR REPLACE FUNCTION public.analytics_trend(
  p_from        date,
  p_to          date,
  p_location    text,
  p_kode        text,
  p_granularity text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH v_gran AS (
    SELECT CASE
      WHEN p_granularity IN ('day', 'week', 'month', 'year') THEN p_granularity
      ELSE 'day'
    END AS g
  ),
  filtered AS (
    SELECT sf.*
    FROM sales_flat(p_from, p_to) sf
    WHERE (p_location IS NULL OR sf.location = p_location)
      AND (p_kode IS NULL OR sf.kode = p_kode)
  ),
  bucketed AS (
    SELECT
      date_trunc((SELECT g FROM v_gran), f.tanggal)::date AS periode,
      SUM(f.revenue) AS revenue,
      SUM(f.profit)  AS profit,
      SUM(f.qty)     AS qty
    FROM filtered f
    GROUP BY periode
  ),
  buckets_json AS (
    SELECT jsonb_agg(
      jsonb_build_object('periode', periode, 'revenue', revenue, 'profit', profit, 'qty', qty)
      ORDER BY periode
    ) AS arr
    FROM bucketed
  ),
  top5 AS (
    SELECT f.kode, SUM(f.qty) AS total_qty
    FROM filtered f
    GROUP BY f.kode
    ORDER BY total_qty DESC
    LIMIT 5
  ),
  top_product_points AS (
    SELECT
      t.kode,
      jsonb_agg(
        jsonb_build_object('periode', b.periode, 'qty', b.qty)
        ORDER BY b.periode
      ) AS points
    FROM top5 t
    JOIN LATERAL (
      SELECT
        date_trunc((SELECT g FROM v_gran), f2.tanggal)::date AS periode,
        SUM(f2.qty) AS qty
      FROM filtered f2
      WHERE f2.kode = t.kode
      GROUP BY periode
    ) b ON true
    GROUP BY t.kode
  ),
  top_product_trend_json AS (
    SELECT jsonb_agg(
      jsonb_build_object('kode', kode, 'points', points)
      ORDER BY kode
    ) AS arr
    FROM top_product_points
  ),
  market_bucketed AS (
    SELECT
      f.location,
      date_trunc((SELECT g FROM v_gran), f.tanggal)::date AS periode,
      SUM(f.revenue) AS revenue
    FROM filtered f
    WHERE f.location IS NOT NULL
    GROUP BY f.location, periode
  ),
  market_points AS (
    SELECT
      location,
      jsonb_agg(jsonb_build_object('periode', periode, 'revenue', revenue) ORDER BY periode) AS points
    FROM market_bucketed
    GROUP BY location
  ),
  market_trend_json AS (
    SELECT jsonb_agg(jsonb_build_object('location', location, 'points', points) ORDER BY location) AS arr
    FROM market_points
  )
  SELECT jsonb_build_object(
    'granularity', (SELECT g FROM v_gran),
    'buckets', COALESCE((SELECT arr FROM buckets_json), '[]'::jsonb),
    'topProductTrend', COALESCE((SELECT arr FROM top_product_trend_json), '[]'::jsonb),
    'marketTrend', COALESCE((SELECT arr FROM market_trend_json), '[]'::jsonb)
  );
$$;

CREATE OR REPLACE FUNCTION public.analytics_forecast(
  p_from                      date,
  p_to                        date,
  p_location                  text,
  p_kode                      text,
  p_granularity               text    DEFAULT 'week',
  p_alpha                     numeric DEFAULT 0.3,
  p_lookback_periods          integer DEFAULT 8,
  p_restock_horizon_periods   integer DEFAULT 2
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH RECURSIVE trend_raw AS (
    SELECT analytics_trend(p_from, p_to, p_location, p_kode, p_granularity) AS t
  ),
  eff_gran AS (
    SELECT (t ->> 'granularity') AS g FROM trend_raw
  ),
  buckets_unnested AS (
    SELECT
      (b ->> 'periode')::date AS periode,
      COALESCE((b ->> 'revenue')::numeric, 0) AS revenue,
      COALESCE((b ->> 'profit')::numeric, 0) AS profit,
      COALESCE((b ->> 'qty')::numeric, 0) AS qty
    FROM trend_raw, jsonb_array_elements((t -> 'buckets')) AS b
  ),
  top_products_unnested AS (
    SELECT
      (tp ->> 'kode') AS kode,
      (pt ->> 'periode')::date AS periode,
      COALESCE((pt ->> 'qty')::numeric, 0) AS qty
    FROM trend_raw,
      jsonb_array_elements((t -> 'topProductTrend')) AS tp,
      jsonb_array_elements((tp -> 'points')) AS pt
  ),
  product_codes AS (
    SELECT DISTINCT kode FROM top_products_unnested
  ),
  customer_series AS (
    SELECT
      date_trunc((SELECT g FROM eff_gran), sf.tanggal)::date AS periode,
      COUNT(DISTINCT sf.pelanggan_id) FILTER (WHERE sf.pelanggan_id IS NOT NULL) AS customer_count
    FROM sales_flat(p_from, p_to) sf
    WHERE (p_location IS NULL OR sf.location = p_location)
      AND (p_kode IS NULL OR sf.kode = p_kode)
    GROUP BY periode
  ),
  all_series AS (
    SELECT 'revenue' AS series_key, periode, revenue AS value FROM buckets_unnested
    UNION ALL
    SELECT 'profit', periode, profit FROM buckets_unnested
    UNION ALL
    SELECT 'qty', periode, qty FROM buckets_unnested
    UNION ALL
    SELECT 'customer', periode, customer_count FROM customer_series
    UNION ALL
    SELECT 'product:' || kode, periode, qty FROM top_products_unnested
  ),
  all_series_rn AS (
    SELECT
      series_key, periode, value,
      ROW_NUMBER() OVER (PARTITION BY series_key ORDER BY periode) AS rn,
      COUNT(*) OVER (PARTITION BY series_key) AS n
    FROM all_series
  ),
  all_series_ranked AS (
    SELECT
      series_key, periode, value, rn, n,
      MAX(rn) OVER (PARTITION BY series_key) AS max_rn
    FROM all_series_rn
  ),
  ma_wma AS (
    SELECT
      series_key,
      AVG(value) FILTER (WHERE rn > max_rn - p_lookback_periods) AS ma,
      SUM(value * (rn - GREATEST(0, max_rn - p_lookback_periods))) FILTER (WHERE rn > max_rn - p_lookback_periods)
        / NULLIF(SUM(rn - GREATEST(0, max_rn - p_lookback_periods)) FILTER (WHERE rn > max_rn - p_lookback_periods), 0) AS wma
    FROM all_series_ranked
    GROUP BY series_key
  ),
  es_calc AS (
    SELECT series_key, rn, value AS smoothed
    FROM all_series_ranked WHERE rn = 1
    UNION ALL
    SELECT b.series_key, b.rn, (p_alpha * b.value) + ((1 - p_alpha) * e.smoothed)
    FROM all_series_ranked b
    JOIN es_calc e ON e.series_key = b.series_key AND b.rn = e.rn + 1
  ),
  es_final AS (
    SELECT DISTINCT ON (series_key) series_key, smoothed AS es
    FROM es_calc
    ORDER BY series_key, rn DESC
  ),
  n_by_series AS (
    SELECT series_key, MAX(n) AS n FROM all_series_ranked GROUP BY series_key
  ),
  forecast_by_series AS (
    SELECT
      nb.series_key,
      nb.n,
      CASE WHEN nb.n >= 2 THEN mw.ma ELSE NULL END AS ma,
      CASE WHEN nb.n >= 2 THEN mw.wma ELSE NULL END AS wma,
      CASE WHEN nb.n >= 2 THEN ef.es ELSE NULL END AS es
    FROM n_by_series nb
    LEFT JOIN ma_wma mw ON mw.series_key = nb.series_key
    LEFT JOIN es_final ef ON ef.series_key = nb.series_key
  ),
  history_json AS (
    SELECT series_key, jsonb_agg(jsonb_build_object('periode', periode, 'value', value) ORDER BY periode) AS arr
    FROM all_series_ranked
    GROUP BY series_key
  ),
  next_periode AS (
    SELECT
      MAX(periode) + (CASE (SELECT g FROM eff_gran)
        WHEN 'day' THEN INTERVAL '1 day'
        WHEN 'week' THEN INTERVAL '7 day'
        WHEN 'month' THEN INTERVAL '1 month'
        WHEN 'year' THEN INTERVAL '1 year'
        ELSE INTERVAL '1 day' END) AS next_date
    FROM buckets_unnested
  ),
  stok_agg AS (
    SELECT
      kode,
      CASE
        WHEN p_location IS NULL        THEN SUM(gudang + cideng + tegalgubug)
        WHEN p_location = 'gudang'     THEN SUM(gudang)
        WHEN p_location = 'cideng'     THEN SUM(cideng)
        WHEN p_location = 'tegalgubug' THEN SUM(tegalgubug)
        ELSE 0
      END AS total_stok
    FROM stok_warna
    WHERE (p_kode IS NULL OR kode = p_kode)
    GROUP BY kode
  )
  SELECT jsonb_build_object(
    'meta', jsonb_build_object(
      'granularity', (SELECT g FROM eff_gran),
      'historyBucketCount', (SELECT COUNT(*) FROM buckets_unnested),
      'alpha', p_alpha,
      'lookbackPeriods', p_lookback_periods,
      'nextPeriodeLabel', (SELECT next_date FROM next_periode)
    ),
    'revenueForecast', jsonb_build_object(
      'history', COALESCE((SELECT arr FROM history_json WHERE series_key = 'revenue'), '[]'::jsonb),
      'ma', (SELECT ma FROM forecast_by_series WHERE series_key = 'revenue'),
      'wma', (SELECT wma FROM forecast_by_series WHERE series_key = 'revenue'),
      'es', (SELECT es FROM forecast_by_series WHERE series_key = 'revenue')
    ),
    'profitForecast', jsonb_build_object(
      'history', COALESCE((SELECT arr FROM history_json WHERE series_key = 'profit'), '[]'::jsonb),
      'ma', (SELECT ma FROM forecast_by_series WHERE series_key = 'profit'),
      'wma', (SELECT wma FROM forecast_by_series WHERE series_key = 'profit'),
      'es', (SELECT es FROM forecast_by_series WHERE series_key = 'profit')
    ),
    'salesForecast', jsonb_build_object(
      'history', COALESCE((SELECT arr FROM history_json WHERE series_key = 'qty'), '[]'::jsonb),
      'ma', (SELECT ma FROM forecast_by_series WHERE series_key = 'qty'),
      'wma', (SELECT wma FROM forecast_by_series WHERE series_key = 'qty'),
      'es', (SELECT es FROM forecast_by_series WHERE series_key = 'qty')
    ),
    'customerForecast', jsonb_build_object(
      'history', COALESCE((SELECT arr FROM history_json WHERE series_key = 'customer'), '[]'::jsonb),
      'ma', (SELECT ma FROM forecast_by_series WHERE series_key = 'customer'),
      'wma', (SELECT wma FROM forecast_by_series WHERE series_key = 'customer'),
      'es', (SELECT es FROM forecast_by_series WHERE series_key = 'customer')
    ),
    'productDemandForecast', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'kode', pn.kode,
        'history', COALESCE((SELECT arr FROM history_json WHERE series_key = 'product:' || pn.kode), '[]'::jsonb),
        'ma', fs.ma,
        'wma', fs.wma,
        'es', fs.es
      ) ORDER BY pn.kode)
      FROM product_codes pn
      LEFT JOIN forecast_by_series fs ON fs.series_key = 'product:' || pn.kode
    ), '[]'::jsonb),
    'restockForecast', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'kode', pn.kode,
        'forecastedDemandNextPeriod', ROUND(GREATEST(0, COALESCE(fs.es, 0))),
        'currentStock', COALESCE(sa.total_stok, 0),
        'suggestedOrderQty', GREATEST(0, ROUND(COALESCE(fs.es, 0) * p_restock_horizon_periods - COALESCE(sa.total_stok, 0)))
      ) ORDER BY pn.kode)
      FROM product_codes pn
      LEFT JOIN forecast_by_series fs ON fs.series_key = 'product:' || pn.kode
      LEFT JOIN stok_agg sa ON sa.kode = pn.kode
      WHERE fs.es IS NOT NULL
    ), '[]'::jsonb)
  );
$$;

CREATE OR REPLACE FUNCTION public.analytics_production(
  p_from date,
  p_to   date,
  p_kode text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH base AS MATERIALIZED (
    SELECT
      pb.id, pb.batch_no, pb.kode_produk, pb.tanggal_produksi,
      pb.total_kain, pb.catatan,
      CASE
        WHEN pb.hpp_per_item IS NOT NULL AND pb.hpp_per_item > 0 THEN pb.hpp_per_item
        ELSE COALESCE(tpl.total_hpp, 0)
      END AS effective_hpp,
      CASE
        WHEN jsonb_array_length(COALESCE(pb.bahan_dipakai, '[]'::jsonb)) > 0 THEN pb.bahan_dipakai
        ELSE COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object(
                'nama_bahan', bi ->> 'nama_bahan',
                'kode_bahan', COALESCE(bi ->> 'kode_bahan', ''),
                'satuan', bi ->> 'satuan',
                'jumlah', ROUND(
                  (COALESCE((bi ->> 'qty_per_baju')::numeric, 0) * COALESCE(pb.total_kain, 0)),
                  2
                )
              )
            )
            FROM jsonb_array_elements(COALESCE(tpl.bahan_items, '[]'::jsonb)) bi
          ),
          '[]'::jsonb
        )
      END AS effective_bahan_dipakai,
      CASE
        WHEN jsonb_array_length(COALESCE(pb.hpp_snapshot -> 'bahan_items', '[]'::jsonb)) > 0
          THEN pb.hpp_snapshot -> 'bahan_items'
        ELSE COALESCE(tpl.bahan_items, '[]'::jsonb)
      END AS jenis_source_items,
      COALESCE((pb.hpp_snapshot ->> 'upah_jahit')::numeric, tpl.upah_jahit, 0) AS upah_jahit,
      COALESCE((pb.hpp_snapshot ->> 'bordir')::numeric, tpl.bordir, 0) AS bordir,
      COALESCE((pb.hpp_snapshot ->> 'biaya_studio')::numeric, tpl.biaya_studio, 0) AS biaya_studio,
      COALESCE(
        (
          SELECT SUM((bi ->> 'subtotal')::numeric)
          FROM jsonb_array_elements(
            CASE
              WHEN jsonb_array_length(COALESCE(pb.hpp_snapshot -> 'bahan_items', '[]'::jsonb)) > 0
                THEN pb.hpp_snapshot -> 'bahan_items'
              ELSE COALESCE(tpl.bahan_items, '[]'::jsonb)
            END
          ) bi
        ), 0
      ) AS biaya_bahan,
      COALESCE(hj.harga_jual, 0) AS effective_harga_jual
    FROM produksi_batch pb
    LEFT JOIN hpp_template tpl ON tpl.kode_produk = pb.kode_produk
    LEFT JOIN (
      SELECT
        kode,
        COALESCE(ROUND(AVG((v ->> 'harga')::numeric))::int, 0) AS harga_jual
      FROM products, jsonb_array_elements(COALESCE(variants, '[]'::jsonb)) v
      WHERE COALESCE((v ->> 'harga')::numeric, 0) > 0
      GROUP BY kode
    ) hj ON hj.kode = pb.kode_produk
    WHERE pb.tanggal_produksi >= p_from
      AND pb.tanggal_produksi <= p_to
      AND (p_kode IS NULL OR pb.kode_produk = p_kode)
  ),

  jenis_lookup AS MATERIALIZED (
    SELECT
      b.id AS batch_id,
      COALESCE(NULLIF(UPPER(TRIM(bi ->> 'kode_bahan')), ''), UPPER(TRIM(bi ->> 'nama_bahan'))) AS match_key,
      COALESCE(bi ->> 'jenis', 'tambahan') AS jenis
    FROM base b
    CROSS JOIN LATERAL jsonb_array_elements(b.jenis_source_items) bi
  ),
  bahan_flat AS MATERIALIZED (
    SELECT
      b.id AS batch_id,
      bh ->> 'nama_bahan' AS nama_bahan,
      bh ->> 'satuan' AS satuan,
      COALESCE((bh ->> 'jumlah')::numeric, 0) AS jumlah,
      COALESCE(jl.jenis, 'tambahan') AS jenis
    FROM base b
    CROSS JOIN LATERAL jsonb_array_elements(b.effective_bahan_dipakai) bh
    LEFT JOIN jenis_lookup jl ON jl.batch_id = b.id
      AND jl.match_key = COALESCE(NULLIF(UPPER(TRIM(bh ->> 'kode_bahan')), ''), UPPER(TRIM(bh ->> 'nama_bahan')))
  ),

  item_rows AS MATERIALIZED (
    SELECT
      s.type AS sale_type,
      s.date AS sale_date,
      item ->> 'kode' AS kode,
      CASE
        WHEN jsonb_typeof(item -> 'warna') = 'array' THEN
          COALESCE((
            SELECT SUM(CASE WHEN (w ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (w ->> 'qty')::numeric ELSE 0 END)
            FROM jsonb_array_elements(item -> 'warna') w
          ), 0)
        ELSE CASE WHEN (item ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (item ->> 'qty')::numeric ELSE 0 END
      END AS qty,
      CASE WHEN (item ->> 'harga') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (item ->> 'harga')::numeric ELSE 0 END AS harga
    FROM sales s
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(s.items, '[]'::jsonb)) item
    WHERE s.type IN ('sale', 'retur')
  ),
  item_daily AS MATERIALIZED (
    SELECT
      ir.kode,
      ir.sale_date,
      SUM(CASE WHEN ir.sale_type = 'sale' THEN ir.qty ELSE -ir.qty END) AS net_qty,
      SUM(ir.qty * ir.harga) FILTER (WHERE ir.sale_type = 'sale') AS revenue_sale,
      SUM(ir.qty) FILTER (WHERE ir.sale_type = 'sale') AS units_sale
    FROM item_rows ir
    WHERE ir.kode IN (SELECT DISTINCT kode_produk FROM base)
    GROUP BY ir.kode, ir.sale_date
  ),
  sell_through AS MATERIALIZED (
    SELECT
      b.id AS batch_id,
      COALESCE(SUM(d.net_qty), 0) AS units_sold,
      COALESCE(SUM(d.revenue_sale), 0) AS revenue_sale,
      COALESCE(SUM(d.units_sale), 0) AS units_sale
    FROM base b
    LEFT JOIN item_daily d ON d.kode = b.kode_produk AND d.sale_date >= b.tanggal_produksi
    GROUP BY b.id
  ),

  batches_enriched AS MATERIALIZED (
    SELECT
      b.id, b.batch_no, b.kode_produk, b.tanggal_produksi,
      b.total_kain, b.catatan,
      b.effective_hpp AS hpp_per_item,
      b.effective_hpp * COALESCE(b.total_kain, 0) AS modal,
      b.biaya_bahan, b.upah_jahit, b.bordir, b.biaya_studio,
      GREATEST(b.effective_hpp - b.biaya_bahan - b.upah_jahit - b.bordir - b.biaya_studio, 0) AS biaya_lainnya,
      b.effective_harga_jual AS harga_jual_avg,
      st.units_sold,
      CASE WHEN COALESCE(b.total_kain, 0) > 0
        THEN ROUND((st.units_sold / b.total_kain::numeric) * 100, 1)
        ELSE 0
      END AS sell_through_pct,
      CASE WHEN st.units_sale > 0 THEN ROUND(st.revenue_sale / st.units_sale, 0) ELSE 0 END AS avg_harga_jual_realized,
      CASE WHEN st.units_sale > 0
        THEN ROUND(st.revenue_sale / st.units_sale, 0) - b.effective_hpp
        ELSE 0
      END AS margin_realized_per_item
    FROM base b
    LEFT JOIN sell_through st ON st.batch_id = b.id
  ),
  batches_json AS (
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', be.id,
        'batchNo', be.batch_no,
        'kodeProduk', be.kode_produk,
        'tanggalProduksi', be.tanggal_produksi,
        'totalKain', COALESCE(be.total_kain, 0),
        'catatan', be.catatan,
        'hppPerItem', be.hpp_per_item,
        'modal', be.modal,
        'costBreakdown', jsonb_build_object(
          'bahan', be.biaya_bahan,
          'jahit', be.upah_jahit,
          'bordir', be.bordir,
          'studio', be.biaya_studio,
          'lainnya', be.biaya_lainnya
        ),
        'hargaJualAvg', be.harga_jual_avg,
        'unitsSoldSinceProduksi', be.units_sold,
        'sellThroughPct', be.sell_through_pct,
        'avgHargaJualRealized', be.avg_harga_jual_realized,
        'marginRealizedPerItem', be.margin_realized_per_item
      )
      ORDER BY be.tanggal_produksi ASC
    ) AS batches
    FROM batches_enriched be
  ),

  bahan_usage_grouped AS (
    SELECT nama_bahan, satuan, jenis, SUM(jumlah) AS jumlah
    FROM bahan_flat
    GROUP BY nama_bahan, satuan, jenis
  ),
  bahan_usage_by_jenis_grouped AS (
    SELECT jenis, satuan, SUM(jumlah) AS jumlah
    FROM bahan_flat
    GROUP BY jenis, satuan
  )

  SELECT jsonb_build_object(
    'batches', COALESCE((SELECT batches FROM batches_json), '[]'::jsonb),
    'ringkasan', jsonb_build_object(
      'totalBatch', (SELECT COUNT(*) FROM base),
      'totalBaju', (SELECT COALESCE(SUM(COALESCE(total_kain, 0)), 0) FROM base),
      'totalModal', (SELECT COALESCE(SUM(effective_hpp * COALESCE(total_kain, 0)), 0) FROM base),
      'hppAvg', (SELECT COALESCE(ROUND(AVG(effective_hpp)), 0)::int FROM base WHERE effective_hpp > 0),
      'hargaJualAvg', (SELECT COALESCE(ROUND(AVG(effective_harga_jual)), 0)::int FROM base WHERE effective_harga_jual > 0),
      'avgSellThroughPct', (SELECT COALESCE(ROUND(AVG(sell_through_pct), 1), 0) FROM batches_enriched WHERE total_kain > 0),
      'batchesMissingHpp', (SELECT COUNT(*) FROM base WHERE effective_hpp = 0)
    ),
    'totalAllTime', (
      SELECT jsonb_build_object(
        'totalBatch', COUNT(*),
        'totalBaju', COALESCE(SUM(COALESCE(pb.total_kain, 0)), 0),
        'totalModal', COALESCE(SUM(
          (CASE WHEN pb.hpp_per_item IS NOT NULL AND pb.hpp_per_item > 0
                THEN pb.hpp_per_item ELSE COALESCE(tpl.total_hpp, 0) END)
          * COALESCE(pb.total_kain, 0)
        ), 0)
      )
      FROM produksi_batch pb
      LEFT JOIN hpp_template tpl ON tpl.kode_produk = pb.kode_produk
      WHERE (p_kode IS NULL OR pb.kode_produk = p_kode)
    ),
    'bahanUsage', COALESCE(
      (SELECT jsonb_agg(
        jsonb_build_object('nama', nama_bahan, 'satuan', satuan, 'jenis', jenis, 'jumlah', jumlah)
        ORDER BY jumlah DESC
      ) FROM bahan_usage_grouped),
      '[]'::jsonb
    ),
    'bahanUsageByJenis', COALESCE(
      (SELECT jsonb_agg(
        jsonb_build_object('jenis', jenis, 'satuan', satuan, 'jumlah', jumlah)
        ORDER BY jumlah DESC
      ) FROM bahan_usage_by_jenis_grouped),
      '[]'::jsonb
    ),
    'dataQuality', jsonb_build_object(
      'batchesMissingHpp', (SELECT COUNT(*) FROM base WHERE effective_hpp = 0),
      'batchesTotal', (SELECT COUNT(*) FROM base)
    )
  );
$$;

drop view public.products_public;

create view public.products_public as
select
  kode, bahan, image, video, seri_warna, detail,
  case
    when jsonb_typeof(variants) = 'array' then (
      select coalesce(jsonb_agg(v.item - 'harga' order by v.ord), '[]'::jsonb)
      from jsonb_array_elements(products.variants) with ordinality as v(item, ord)
    )
    else '[]'::jsonb
  end as variants,
  warna, warna_images, position, created_at
from public.products;

revoke insert, update, delete, truncate, references, trigger
  on public.products_public from anon, authenticated;
grant select on public.products_public to anon, authenticated;

alter table public.products drop column nama;
alter table public.produksi_batch drop column nama_produk;
alter table public.jahit_cards drop column nama_produk;
alter table public.cmt_jahit_kirim drop column nama_produk;
alter table public.cmt_setoran_full drop column nama_produk;
alter table public.gaji_qc drop column nama_produk;
alter table public.sampel_kiriman_item drop column nama;

do $$
declare
  v_left text;
begin
  select string_agg(p.oid::regprocedure::text, ', ')
    into v_left
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosrc ~* '\mnama_produk\M';
  if v_left is not null then
    raise exception 'Masih ada fungsi yang memakai nama_produk: %. Semua dibatalkan.', v_left;
  end if;
end;
$$;

notify pgrst, 'reload schema';

commit;

select table_name as tabel, count(*) as nama_tersimpan
from deera_backup.product_name
group by table_name
order by table_name;
