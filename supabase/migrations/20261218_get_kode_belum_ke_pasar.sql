-- get_kode_belum_ke_pasar()
-- Admin: "tambahin informasi, jika kode tersebut belum pernah dibawa ke
-- pasar cideng/tegalgubug" -- stok_warna.cideng/tegalgubug cuma snapshot
-- SAAT INI (bisa 0 krn belum pernah dikirim KE SANA, ATAU krn sudah
-- pernah dikirim lalu habis terjual) -- dua kondisi itu beda informasi
-- buat admin, jadi harus ditelusuri dari histori, bukan dari stok_warna
-- saat ini saja.
-- "Pernah ke lokasi X" = salah satu dari:
--   1. stok_warna saat ini di lokasi X > 0 (otomatis pernah)
--   2. ada transfer status='approved' ke lokasi X yang bawa kode ini
--   3. ada sales.stok_adjustments yang nyata ngurangi/nambah stok di
--      lokasi X utk kode ini (BUKAN sales.location -- lihat catatan di
--      bawah, keduanya bisa beda)
--   4. ada product_history action='stok-opname' yang snapshot-nya
--      mencatat angka > 0 di kolom lokasi X utk kode ini (hitungan
--      manual langsung di lokasi itu, tanpa lewat Transfer)
-- Return jsonb sparse: {kode: ["cideng","tegalgubug"]} -- HANYA daftar
-- lokasi yg BELUM PERNAH; kode yg sudah pernah ke keduanya tidak ikut
-- muncul di hasil (payload kecil, sama pola dgn get_product_badges).
--
-- CATATAN sales.location vs stok_adjustments.location: sales.location
-- cuma label "pasar hari ini" (lihat marketDay.js) -- qty yg terjual
-- bisa saja tetap dipotong dari stok GUDANG kalau item itu belum/tidak
-- dibawa fisik ke pasar itu (mis. titip-jual on-the-spot). Makanya
-- sumber kebenaran "pernah ke lokasi X" HARUS dari stok_adjustments[].location
-- (lokasi stok_warna yg BENAR-BENAR dipotong/ditambah), bukan sales.location.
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
