-- Salinan analytics_production yang sudah berjalan di production (dibaca 29 Des 2026), jadi tidak perlu dijalankan lagi.
-- Hasilnya sama dengan 20260719_analytics_phase9_production_rpc.sql, tapi penjualan dijumlahkan per kode dan hari dulu supaya cepat.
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
      pb.id, pb.batch_no, pb.kode_produk, pb.nama_produk, pb.tanggal_produksi,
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
      b.id, b.batch_no, b.kode_produk, b.nama_produk, b.tanggal_produksi,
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
        'namaProduk', be.nama_produk,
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

GRANT EXECUTE ON FUNCTION public.analytics_production(date, date, text) TO authenticated;
