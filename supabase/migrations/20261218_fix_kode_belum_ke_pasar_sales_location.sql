-- FIX get_kode_belum_ke_pasar(): badge "belum pernah" kontradiksi dgn
-- angka Terjual yg SUDAH tampil di seksi yg sama (Admin: "udah ada yang
-- terjual tapi tulisannya belum pernah dibawa", kasus nyata D-115-MIL
-- Terjual 20 di Tegalgubug tapi tetap ditandai "Belum Pernah").
--
-- Penyebab: Terjual per lokasi (get_sales_summary_by_product) dihitung
-- dari sales.location (label "pasar hari ini", lihat marketDay.js),
-- SEDANGKAN migrasi awal get_kode_belum_ke_pasar() sengaja HANYA percaya
-- sales.stok_adjustments[].location (lokasi stok yg benar2 dipotong) --
-- karena di produksi ditemukan kasus sales.location='tegalgubug' tapi
-- stok_adjustments[].location='gudang' (barang dijual atas nama pasar
-- itu, tapi stok fisik dipotong dari gudang).
--
-- Itu beda sumber kebenaran yg valid buat tujuan berbeda, tapi hasilnya
-- KONTRADIKTIF kalau ditampilkan berdampingan di 1 layar yg sama. Admin
-- tidak peduli nuansa itu -- yg mereka lihat adalah "kok udah kejual di
-- sini tapi katanya belum pernah ke sini". Jadi "visited" ditambah 1
-- sumber lagi: sales.location + items[].kode (persis logika yg dipakai
-- get_sales_summary_by_product utk Terjual), supaya KONSISTEN dgn apa
-- yg sudah ditampilkan sebagai Terjual -- bukan ganti sumber lama, cuma
-- ditambah (union), jadi badge "belum pernah" makin konservatif (makin
-- jarang salah tampil), sesuai sifatnya sbg info peringatan tambahan.
CREATE OR REPLACE FUNCTION public.get_kode_belum_ke_pasar()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH visited AS (
    SELECT kode, 'cideng'::text AS lokasi FROM stok_warna WHERE COALESCE(cideng, 0) > 0
    UNION
    SELECT kode, 'tegalgubug' FROM stok_warna WHERE COALESCE(tegalgubug, 0) > 0
    UNION
    SELECT item ->> 'kode', t.to_location
    FROM transfers t
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(t.items, '[]'::jsonb)) AS item
    WHERE t.status = 'approved' AND t.to_location IN ('cideng', 'tegalgubug') AND item ->> 'kode' IS NOT NULL
    UNION
    SELECT adj ->> 'kode', adj ->> 'location'
    FROM sales s
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(s.stok_adjustments, '[]'::jsonb)) AS adj
    WHERE adj ->> 'location' IN ('cideng', 'tegalgubug') AND adj ->> 'kode' IS NOT NULL
    UNION
    SELECT item ->> 'kode', s.location
    FROM sales s
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(s.items, '[]'::jsonb)) AS item
    WHERE s.type = 'sale' AND s.location IN ('cideng', 'tegalgubug') AND item ->> 'kode' IS NOT NULL
    UNION
    SELECT h.kode, 'cideng'
    FROM product_history h
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(h.snapshot) = 'array' THEN h.snapshot
        WHEN jsonb_typeof(h.snapshot -> 'rows') = 'array' THEN h.snapshot -> 'rows'
        ELSE '[]'::jsonb
      END
    ) AS row_item
    WHERE h.action = 'stok-opname' AND h.kode IS NOT NULL
      AND COALESCE((row_item ->> 'cideng')::numeric, 0) > 0
    UNION
    SELECT h.kode, 'tegalgubug'
    FROM product_history h
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(h.snapshot) = 'array' THEN h.snapshot
        WHEN jsonb_typeof(h.snapshot -> 'rows') = 'array' THEN h.snapshot -> 'rows'
        ELSE '[]'::jsonb
      END
    ) AS row_item
    WHERE h.action = 'stok-opname' AND h.kode IS NOT NULL
      AND COALESCE((row_item ->> 'tegalgubug')::numeric, 0) > 0
  ),
  never AS (
    SELECT p.kode, loc.lokasi
    FROM products p
    CROSS JOIN (VALUES ('cideng'), ('tegalgubug')) AS loc(lokasi)
    WHERE NOT EXISTS (SELECT 1 FROM visited v WHERE v.kode = p.kode AND v.lokasi = loc.lokasi)
  )
  SELECT COALESCE(jsonb_object_agg(kode, lokasi_list), '{}'::jsonb)
  FROM (
    SELECT kode, jsonb_agg(lokasi ORDER BY lokasi) AS lokasi_list
    FROM never
    GROUP BY kode
  ) x;
$$;
