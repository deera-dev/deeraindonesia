-- get_buku_potongan: same result, totals per location are summed once with a join
-- instead of one subquery per expected_stok row x location. Applied to production 26 Des 2026.
CREATE OR REPLACE FUNCTION public.get_buku_potongan()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH sold AS (
    SELECT a.key1 AS kode, b.key2 AS size, c.key3 AS warna, c.v::int AS sold
    FROM jsonb_each(public.get_sold_summary_by_variant()) a(key1, val1),
         jsonb_each(a.val1) b(key2, val2),
         jsonb_each_text(b.val2) c(key3, v)
  ),
  dikirim AS (
    SELECT a.key1 AS kode, b.key2 AS size, c.key3 AS warna, c.v::int AS dikirim
    FROM jsonb_each(public.get_keep_terkirim_summary_by_variant()) a(key1, val1),
         jsonb_each(a.val1) b(key2, val2),
         jsonb_each_text(b.val2) c(key3, v)
  ),
  e AS (
    SELECT row_number() OVER () AS rid, kode, size, COALESCE(warna, '_') AS warna, COALESCE(expected_qty, 0) AS expected,
           baseline_gudang, baseline_cideng, baseline_tegalgubug, baseline_ngorder, baseline_at
    FROM expected_stok
  ),
  sold_loc_items AS (
    SELECT s.created_at AS at, s.location AS loc, item ->> 'kode' AS kode, item ->> 'size' AS size,
      CASE WHEN jsonb_typeof(item -> 'warna') = 'array' THEN COALESCE(warna_elem ->> 'nama', '_') ELSE '_' END AS warna,
      (CASE WHEN s.type = 'retur' THEN -1 ELSE 1 END) *
      CASE
        WHEN jsonb_typeof(item -> 'warna') = 'array' THEN
          CASE WHEN (warna_elem ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (warna_elem ->> 'qty')::numeric ELSE 0 END
        ELSE
          CASE WHEN (item ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (item ->> 'qty')::numeric ELSE 0 END
      END AS signed_qty
    FROM sales s
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(s.items, '[]'::jsonb)) AS item
    LEFT JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(item -> 'warna') = 'array' THEN item -> 'warna' ELSE '[null]'::jsonb END
    ) AS warna_elem ON true
    WHERE s.type IN ('sale', 'retur')
  ),
  dikirim_loc_items AS (
    SELECT k.updated_at AS at, k.location AS loc, item ->> 'kode' AS kode, item ->> 'size' AS size,
      CASE WHEN jsonb_typeof(item -> 'warna') = 'array' THEN COALESCE(warna_elem ->> 'nama', '_') ELSE '_' END AS warna,
      CASE
        WHEN jsonb_typeof(item -> 'warna') = 'array' THEN
          CASE WHEN (warna_elem ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (warna_elem ->> 'qty')::numeric ELSE 0 END
        ELSE
          CASE WHEN (item ->> 'qty') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (item ->> 'qty')::numeric ELSE 0 END
      END AS qty
    FROM keep_orders k
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(k.items, '[]'::jsonb)) AS item
    LEFT JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(item -> 'warna') = 'array' THEN item -> 'warna' ELSE '[null]'::jsonb END
    ) AS warna_elem ON true
    WHERE k.status = 'terkirim'
  ),
  transfer_flow AS (
    SELECT t.approved_at AS at, t.from_location AS loc, item ->> 'kode' AS kode, item ->> 'size' AS size,
           COALESCE(item ->> 'warna', '_') AS warna,
           -COALESCE((item ->> 'qty')::numeric, 0) AS signed_qty
    FROM transfers t
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(t.items, '[]'::jsonb)) AS item
    WHERE t.status = 'approved'
    UNION ALL
    SELECT t.approved_at, t.to_location, item ->> 'kode', item ->> 'size', COALESCE(item ->> 'warna', '_'),
           COALESCE((item ->> 'qty')::numeric, 0)
    FROM transfers t
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(t.items, '[]'::jsonb)) AS item
    WHERE t.status = 'approved'
  ),
  flows AS (
    SELECT at, loc, kode, size, warna, signed_qty AS delta FROM transfer_flow
    UNION ALL
    SELECT at, loc, kode, size, warna, -signed_qty FROM sold_loc_items
    UNION ALL
    SELECT at, loc, kode, size, warna, -qty FROM dikirim_loc_items
  ),
  locs AS (
    SELECT unnest(ARRAY['gudang', 'cideng', 'tegalgubug', 'ngorder']) AS loc
  ),
  el AS (
    SELECT e.*, l.loc FROM e CROSS JOIN locs l
  ),
  flow_sum AS (
    SELECT el.rid, el.loc, SUM(f.delta) AS delta
    FROM el
    JOIN flows f
      ON f.kode = el.kode AND f.size = el.size AND f.warna = el.warna AND f.loc = el.loc
     AND (el.baseline_at IS NULL OR f.at > el.baseline_at)
    GROUP BY el.rid, el.loc
  ),
  per_row_loc AS (
    SELECT el.kode, el.size, el.warna, el.loc,
      GREATEST(0,
        (CASE WHEN el.baseline_at IS NOT NULL THEN
           CASE el.loc
             WHEN 'gudang' THEN COALESCE(el.baseline_gudang, 0)
             WHEN 'cideng' THEN COALESCE(el.baseline_cideng, 0)
             WHEN 'tegalgubug' THEN COALESCE(el.baseline_tegalgubug, 0)
             WHEN 'ngorder' THEN COALESCE(el.baseline_ngorder, 0)
           END
         ELSE
           CASE WHEN el.loc = 'gudang' THEN el.expected ELSE 0 END
         END)
        + COALESCE(fs.delta, 0)
      ) AS seharusnya
    FROM el
    LEFT JOIN flow_sum fs ON fs.rid = el.rid AND fs.loc = el.loc
  ),
  row_loc_json AS (
    SELECT kode, size, warna, jsonb_object_agg(loc, jsonb_build_object('seharusnya', seharusnya)) AS by_location
    FROM per_row_loc
    GROUP BY kode, size, warna
  ),
  per_row AS (
    SELECT e.kode, e.size, e.warna, e.expected,
           COALESCE(s.sold, 0) AS sold,
           COALESCE(d.dikirim, 0) AS dikirim
    FROM e
    LEFT JOIN sold s ON s.kode = e.kode AND s.size = e.size AND s.warna = e.warna
    LEFT JOIN dikirim d ON d.kode = e.kode AND d.size = e.size AND d.warna = e.warna
  ),
  per_size_loc AS (
    SELECT kode, size, loc, SUM(seharusnya)::int AS seharusnya
    FROM per_row_loc
    GROUP BY kode, size, loc
  ),
  size_loc_json AS (
    SELECT kode, size, jsonb_object_agg(loc, jsonb_build_object('seharusnya', seharusnya)) AS by_location
    FROM per_size_loc
    GROUP BY kode, size
  ),
  sold_size AS (
    SELECT kode, size, SUM(sold) AS sold FROM sold GROUP BY kode, size
  ),
  dikirim_size AS (
    SELECT kode, size, SUM(dikirim) AS dikirim FROM dikirim GROUP BY kode, size
  ),
  per_size AS (
    SELECT e.kode, e.size,
           SUM(e.expected)::int AS expected,
           COALESCE(ss.sold, 0)::int AS sold,
           COALESCE(ds.dikirim, 0)::int AS dikirim
    FROM (SELECT kode, size, SUM(expected) AS expected FROM e GROUP BY kode, size) e
    LEFT JOIN sold_size ss ON ss.kode = e.kode AND ss.size = e.size
    LEFT JOIN dikirim_size ds ON ds.kode = e.kode AND ds.size = e.size
    GROUP BY e.kode, e.size, e.expected, ss.sold, ds.dikirim
  ),
  per_kode_loc AS (
    SELECT kode, loc, SUM(seharusnya)::int AS seharusnya
    FROM per_row_loc
    GROUP BY kode, loc
  ),
  kode_loc_json AS (
    SELECT kode, jsonb_object_agg(loc, jsonb_build_object('seharusnya', seharusnya)) AS by_location
    FROM per_kode_loc
    GROUP BY kode
  ),
  per_kode AS (
    SELECT kode, SUM(expected)::int AS expected, SUM(sold)::int AS sold, SUM(dikirim)::int AS dikirim
    FROM per_size GROUP BY kode
  )
  SELECT jsonb_build_object(
    'rows', COALESCE((
      SELECT jsonb_object_agg(pr.kode || '__' || pr.size || '__' || pr.warna,
        jsonb_build_object('expected', pr.expected, 'sold', pr.sold, 'dikirim', pr.dikirim,
          'seharusnya', GREATEST(0, pr.expected - pr.sold - pr.dikirim),
          'byLocation', COALESCE(rl.by_location, '{}'::jsonb)))
      FROM per_row pr
      LEFT JOIN row_loc_json rl ON rl.kode = pr.kode AND rl.size = pr.size AND rl.warna = pr.warna
    ), '{}'::jsonb),
    'sizes', COALESCE((
      SELECT jsonb_object_agg(ps.kode || '__' || ps.size,
        jsonb_build_object('expected', ps.expected, 'sold', ps.sold, 'dikirim', ps.dikirim,
          'seharusnya', GREATEST(0, ps.expected - ps.sold - ps.dikirim),
          'byLocation', COALESCE(sl.by_location, '{}'::jsonb)))
      FROM per_size ps
      LEFT JOIN size_loc_json sl ON sl.kode = ps.kode AND sl.size = ps.size
    ), '{}'::jsonb),
    'kodes', COALESCE((
      SELECT jsonb_object_agg(pk.kode,
        jsonb_build_object('expected', pk.expected, 'sold', pk.sold, 'dikirim', pk.dikirim,
          'seharusnya', GREATEST(0, pk.expected - pk.sold - pk.dikirim),
          'byLocation', COALESCE(kl.by_location, '{}'::jsonb)))
      FROM per_kode pk
      LEFT JOIN kode_loc_json kl ON kl.kode = pk.kode
    ), '{}'::jsonb)
  );
$function$;
