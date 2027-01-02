-- Reads only. Lists the pieces of batches made before 20270101_production_fills_stock.sql that are
-- still at the sewers and would go into Gudang with sync-old-batches.sql, and what stays out and why.
-- Both files decide with the same query: change them together.

do $$
begin
  if to_regclass('public.batch_stock') is null or to_regprocedure('public.batch_pieces(jsonb)') is null
    or not exists (select 1 from pg_trigger where tgname = 'move_batch_stock' and not tgisinternal) then
    raise exception 'BELUM BISA, belum ada yang diubah: jalanin stok-produksi.sql dulu, hasilnya harus terpasang 7. Habis itu jalanin file ini lagi.';
  end if;
end $$;

with batches as (
  select b.id, b.batch_no, b.kode_produk as kode, b.tanggal_produksi, b.created_at
  from public.produksi_batch b
  where not b.stock_on_save
),
pieces as (
  select b.*, t.size, t.warna, t.qty
  from batches b
  join public.produksi_batch p on p.id = b.id
  cross join lateral public.batch_pieces(p.sizes) t
),
-- Everything a size and color still has or had: stock in all places, sold, sent. Pieces that newer
-- batches put into stock themselves don't count for the old ones.
moved as (
  select w.kode, w.size, w.warna, w.gudang + w.cideng + w.tegalgubug + w.ngorder as qty from public.stok_warna w
  union all
  select k.key, z.key, q.key, greatest(0, q.value::numeric)
  from (values (public.get_sold_summary_by_variant()), (public.get_keep_terkirim_summary_by_variant())) as m(doc)
  cross join lateral jsonb_each(coalesce(m.doc, '{}'::jsonb)) k
  cross join lateral jsonb_each(k.value) z
  cross join lateral jsonb_each_text(z.value) q
  union all
  select b.kode_produk, s.size, s.warna, -s.in_stock
  from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
),
found_piece as (select kode, size, warna, greatest(0, sum(qty)) as qty from moved group by 1, 2, 3),
found_code as (select kode, greatest(0, sum(qty)) as qty from moved group by 1),
finished as (
  select kode, sum(qty) as qty
  from (
    select i ->> 'kode_produk' as kode, coalesce(nullif(i ->> 'jumlah', '')::numeric, 0) as qty
    from public.gaji_finishing f cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
    union all
    select v.kode_produk, coalesce(nullif(i ->> 'qty', '')::numeric, 0)
    from public.cmt_setoran_full v cross join lateral jsonb_array_elements(coalesce(v.items, '[]'::jsonb)) i
  ) x
  group by kode
),
-- Older batches of the same code are taken to have come in first.
totals as (
  select b.id, x.cut,
         greatest(0, coalesce(f.qty, 0) - x.before) as finished,
         greatest(0, coalesce(a.qty, 0) - x.before) as found
  from batches b
  cross join lateral (
    select coalesce(sum(p.qty) filter (where p.id = b.id), 0) as cut,
           coalesce(sum(p.qty) filter (where p.id <> b.id), 0) as before
    from pieces p where p.kode = b.kode and (p.created_at, p.id) <= (b.created_at, b.id)
  ) x
  left join finished f on f.kode = b.kode
  left join found_code a on a.kode = b.kode
),
judged as (
  select p.*, t.cut, t.finished, t.found as found_batch, o.before,
         least(p.qty, greatest(0, coalesce(a.qty, 0) - o.before))::integer as found,
         c.id is not null as has_card, l.logged,
         exists (select 1 from public.jahit_cards j where j.batch_id = p.id) as has_cards,
         case
           when l.logged then 'logged'
           when coalesce(a.qty, 0) >= o.before + p.qty then 'complete'
           when c.id is null then 'no card'
           -- Not known whether these three were ever sewn (answer of Dec 30, 2026).
           when p.kode = 'D-121-TUL' and upper(p.warna) = 'BIRU' then 'unknown'
           when pr.kode is null
             or not exists (select 1 from jsonb_array_elements(coalesce(pr.variants, '[]'::jsonb)) v where v ->> 'size' = p.size)
             or (p.warna <> '_' and not p.warna = any (coalesce(pr.warna, '{}'))) then 'not in product'
           when pr.discontinued then 'discontinued'
           when p.tanggal_produksi < current_date - 45 then 'too old'
           when o.before > 0 and coalesce(a.qty, 0) > 0 and coalesce(a.qty, 0) <> o.before then 'cut before'
           when coalesce(a.qty, 0) - o.before > 0 then 'partly in'
           else 'open' end as verdict
  from pieces p
  join totals t on t.id = p.id
  left join found_piece a on a.kode = p.kode and a.size = p.size and a.warna = p.warna
  left join public.products pr on pr.kode = p.kode
  left join public.jahit_cards c on c.batch_id = p.id and c.size = p.size and c.warna = p.warna
  cross join lateral (
    select coalesce(sum(q.qty), 0) as before from pieces q
    where q.kode = p.kode and q.size = p.size and q.warna = p.warna and (q.created_at, q.id) < (p.created_at, p.id)
  ) o
  cross join lateral (
    select exists (
      select 1 from public.stok_masuk_log g
      where g.jahit_card_id = c.id or (g.cmt_jahit_kirim_id is not null and g.cmt_jahit_kirim_id = c.cmt_jahit_kirim_id)
    ) as logged
  ) l
),
-- Pieces are only taken to be at the sewers when the whole batch agrees: nothing reached stock or a
-- buyer without being finished first, and what was finished leaves room for them.
plan as (
  select j.*,
         case
           when j.verdict <> 'open' then j.verdict
           when j.found_batch > j.finished then 'came in unrecorded'
           when sum(j.qty) filter (where j.verdict = 'open') over (partition by j.id) > j.cut - j.finished then 'finished'
           else 'ready' end as result
  from judged j
)
, reasons(result, no, label) as (values
  ('finished', 1, 'Udah difinishing tapi belum semua masuk stok. Masukin lewat Gajian, atau memang rusak/hilang'),
  ('came in unrecorded', 2, 'Barangnya udah ada yang di stok atau terjual tanpa catatan finishing, jadi nggak kebaca sisanya masih dijahit atau hilang'),
  ('partly in', 3, 'Warna ini udah masuk sebagian, sisanya nggak jelas'),
  ('cut before', 4, 'Kode dan warna ini pernah dipotong sebelumnya, nggak bisa dibedain'),
  ('too old', 5, 'Dipotong lebih dari 45 hari lalu dan belum ada yang masuk'),
  ('not in product', 6, 'Ukuran atau warnanya nggak ada di data produk'),
  ('no card', 7, 'Kartu jahitnya nggak ada'),
  ('unknown', 8, 'Belum jelas udah dijahit atau belum'),
  ('discontinued', 9, 'Kodenya ditandai sold out permanen'),
  ('logged', 10, 'Udah pernah dimasukin lewat Gajian, sekarang kurang: rusak, hilang, atau salah hitung')
),
ready_batch as (
  select kode, batch_no, tanggal_produksi, sum(qty) as pcs,
         string_agg(per_size.txt, '; ' order by per_size.size) as detail, max(cut) as cut, max(found_batch) as found_batch
  from (
    select id, kode, batch_no, tanggal_produksi, size, sum(qty) as qty, max(cut) as cut, max(found_batch) as found_batch,
           size || ': ' || string_agg(case when warna = '_' then 'tanpa warna' else warna end || ' ' || qty, ', ' order by warna) as txt
    from plan where result = 'ready' group by id, kode, batch_no, tanggal_produksi, size
  ) per_size
  group by id, kode, batch_no, tanggal_produksi
),
left_out as (
  select result, kode, sum(qty - found) as pcs
  from plan
  where result not in ('ready', 'complete') and has_cards and qty > found
  group by result, kode
)
select status, kode, pcs, rincian
from (
  select 1 as part, 0 as no, 'TOTAL BISA MASUK GUDANG' as status, count(distinct kode) || ' kode' as kode, coalesce(sum(pcs), 0) as pcs,
         'Belum ada yang diubah, ini baru daftarnya' as rincian
  from ready_batch
  union all
  select 2, 0, 'bisa masuk', kode, pcs,
         format('%s | potong %s pcs tgl %s, udah ketemu %s', detail, cut, to_char(tanggal_produksi, 'DD/MM'), found_batch)
  from ready_batch
  union all
  select 3, r.no, 'nggak dimasukin', count(*) || ' kode', sum(l.pcs),
         r.label || ': ' || string_agg(l.kode || ' ' || l.pcs, ', ' order by l.pcs desc, l.kode)
  from left_out l join reasons r on r.result = l.result
  group by r.no, r.label
  union all
  select 4, 0, 'nggak dihitung', count(distinct id) || ' potongan', null, 'Potongan lama tanpa kartu jahit, dianggap udah selesai semua'
  from plan where not has_cards
  having count(*) > 0
) x
order by part, no, pcs desc nulls last, kode;
