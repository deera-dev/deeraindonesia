-- Audit Persiapan Pasar (November 2026):
-- 1. "Tidak Bergerak" sebelumnya cek penjualan per KODE saja, jadi 1 warna
--    yang laku menyembunyikan warna lain dari kode yang sama yang benar2
--    tidak bergerak. Sekarang dicek per kode+size+warna.
-- 2. "Butuh" sebelumnya tidak memperhitungkan transfer yang SUDAH dibuat
--    tapi belum di-approve ke pasar yang sama — risiko transfer dobel
--    kalau halaman dibuka ulang sebelum transfer sebelumnya diproses.
--    Sekarang butuh dikurangi pendingQty (qty yang sudah di transfer
--    pending ke pasar ini), dan pendingQty ditampilkan ke admin.
-- 3. Kode TANPA riwayat produksi_batch sebelumnya di-exclude total via
--    inner join + bool_or(punya_warna) — sekarang left join, kode manual
--    (tanpa riwayat) tetap dihitung, cuma selalu urutan tanggal nulls last.
-- 4. Urutan kartu restock sekarang prioritas urgensi (anyHampirHabis,
--    maxButuh) dulu, baru tanggal produksi — produk paling butuh direstock
--    tidak lagi terkubur di tengah kalau dia bukan produk baru.
CREATE OR REPLACE FUNCTION public.get_pasar_restock(p_market text, p_days integer DEFAULT 14, p_target integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  other text;
  res jsonb;
begin
  if p_market not in ('cideng', 'tegalgubug') then
    return jsonb_build_object('restock', '[]'::jsonb, 'tidak_bergerak', '[]'::jsonb);
  end if;
  other := case p_market when 'cideng' then 'tegalgubug' else 'cideng' end;

  with prod as (
    select kode_produk as kode, max(tanggal_produksi) as tanggal
    from produksi_batch group by kode_produk
  ),
  pending_qtys as (
    select item ->> 'kode' as kode,
           item ->> 'size' as size,
           coalesce(nullif(item ->> 'warna', ''), '_') as warna,
           sum(coalesce((item ->> 'qty')::integer, 0)) as pending_qty
    from transfers t, jsonb_array_elements(coalesce(t.items, '[]'::jsonb)) item
    where t.status = 'pending' and t.to_location = p_market
    group by 1, 2, 3
  ),
  rows as (
    select z.kode, z.size, z.warna,
           coalesce(z.gudang, 0) as gudang,
           case p_market when 'cideng' then coalesce(z.cideng, 0) else coalesce(z.tegalgubug, 0) end as m_qty,
           case other when 'cideng' then coalesce(z.cideng, 0) else coalesce(z.tegalgubug, 0) end as o_qty,
           coalesce(z.gudang, 0) + coalesce(z.cideng, 0) + coalesce(z.tegalgubug, 0) as total,
           pr.tanggal
    from stok_warna z left join prod pr on pr.kode = z.kode
    where coalesce(z.warna, '') not in ('', '_')
  ),
  det as (
    select r.*, least(p_target, r.total) as target,
           greatest(least(p_target, r.total) - r.m_qty - coalesce(pq.pending_qty, 0), 0) as butuh,
           coalesce(pq.pending_qty, 0) as pending_qty,
           (r.total < p_target) as hampir_habis
    from rows r
    left join pending_qtys pq on pq.kode = r.kode and pq.size = r.size and pq.warna = r.warna
  ),
  restock_cards as (
    select kode, tanggal,
           jsonb_agg(jsonb_build_object(
             'size', size, 'warna', warna, 'marketQty', m_qty, 'gudangQty', gudang, 'otherQty', o_qty,
             'otherMarket', other, 'total', total, 'target', target, 'butuh', butuh,
             'pendingQty', pending_qty,
             'menipis', butuh > 0, 'hampirHabis', hampir_habis)
             order by (butuh > 0) desc, butuh desc, size, warna) as details,
           max(butuh) as max_butuh,
           bool_or(hampir_habis and butuh > 0) as any_hampir
    from det group by kode, tanggal
    having max(butuh) > 0
  ),
  sold as (
    select distinct item ->> 'kode' as kode,
           item ->> 'size' as size,
           coalesce(nullif(item ->> 'warna', ''), '_') as warna
    from sales s, jsonb_array_elements(coalesce(s.items, '[]'::jsonb)) item
    where s.location = p_market and s.type = 'sale' and s.date >= current_date - p_days
  ),
  tb_cards as (
    select kode, tanggal,
           jsonb_agg(jsonb_build_object('size', size, 'warna', warna, 'marketQty', m_qty) order by m_qty desc, size, warna) as details,
           sum(m_qty) as total_m
    from rows r
    where m_qty > 0
      and not exists (
        select 1 from sold so where so.kode = r.kode and so.size = r.size and so.warna = r.warna
      )
    group by kode, tanggal
  )
  select jsonb_build_object(
    'restock', coalesce((select jsonb_agg(jsonb_build_object('kode', kode, 'details', details, 'maxButuh', max_butuh, 'anyHampirHabis', any_hampir)
                         order by any_hampir desc, max_butuh desc, tanggal desc nulls last, kode desc) from restock_cards), '[]'::jsonb),
    'tidak_bergerak', coalesce((select jsonb_agg(jsonb_build_object('kode', kode, 'details', details, 'totalMarketQty', total_m)
                         order by tanggal desc nulls last, kode desc) from tb_cards), '[]'::jsonb)
  ) into res;
  return res;
end $function$;
