-- Omset dan laba per hari per pasar + biaya pasar tersimpan, untuk BEP harian di Kota Deera.
-- Fungsi baru saja, tidak mengubah fungsi lain. Kembalikan: DROP FUNCTION public.analytics_bep_harian(date, date);

CREATE OR REPLACE FUNCTION public.analytics_bep_harian(p_from date, p_to date)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH per_hari AS (
    SELECT sf.tanggal, sf.location, SUM(sf.revenue) AS revenue, SUM(sf.profit) AS profit
    FROM sales_flat(p_from, p_to) sf
    WHERE sf.location IS NOT NULL AND sf.location <> 'gudang'
    GROUP BY sf.tanggal, sf.location
  )
  SELECT jsonb_build_object(
    'days', COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
          'tanggal', tanggal, 'location', location, 'revenue', revenue, 'profit', profit
        ) ORDER BY tanggal, location) FROM per_hari),
      '[]'::jsonb),
    'biaya', COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
          'lokasi', lokasi,
          'transport_per_trip', transport_per_trip,
          'sewa_lapak_per_tahun', sewa_lapak_per_tahun
        ) ORDER BY lokasi) FROM lokasi_pasar_biaya),
      '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.analytics_bep_harian(date, date) TO authenticated;
