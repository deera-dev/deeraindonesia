-- Puts the pieces of batches made before 20270101_production_fills_stock.sql that are still at the
-- sewers into Gudang, unchecked, and lets those batches follow the new way from then on. Run
-- check-old-batches.sql first: both decide with the same query, so change them together.
-- Running it again adds nothing. Undo: undo-sync-old-batches.sql

begin;
set local lock_timeout = '5s';

do $$
begin
  if to_regclass('public.batch_stock') is null or to_regprocedure('public.batch_pieces(jsonb)') is null
    or not exists (select 1 from pg_trigger where tgname = 'move_batch_stock' and not tgisinternal) then
    raise exception 'BELUM BISA, belum ada yang diubah: jalanin stok-produksi.sql dulu, hasilnya harus terpasang 7. Habis itu jalanin file ini lagi.';
  end if;
end $$;

create table if not exists public.batch_stock_synced (
  batch_id uuid not null references public.produksi_batch(id) on delete cascade,
  size text not null,
  warna text not null,
  added integer not null,
  synced_at timestamptz not null default now(),
  primary key (batch_id, size, warna)
);
alter table public.batch_stock_synced enable row level security;
revoke all on public.batch_stock_synced from anon, authenticated;

-- Nobody sells, counts or saves a batch in between, so the list can't be out of date.
lock table public.produksi_batch, public.stok_warna in share row exclusive mode;

create temp table old_batch_plan on commit drop as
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
select * from plan where id in (select id from plan where result = 'ready');

insert into public.batch_stock_synced (batch_id, size, warna, added)
select id, size, warna, qty from old_batch_plan where result = 'ready';

-- Every size and color of these batches gets a line. What payroll put into stock before is settled;
-- what is unclear keeps what was found, so payroll can still add the rest, as it did until now.
insert into public.batch_stock (batch_id, size, warna, qty, in_stock, unchecked, counted_at)
select id, size, warna, qty,
       case when result = 'ready' then qty else found end,
       case when result = 'ready' then qty else 0 end,
       case when logged then now() end
from old_batch_plan;

insert into public.stok_warna as w (kode, size, warna, gudang)
select kode, size, warna, sum(qty) from old_batch_plan where result = 'ready' group by 1, 2, 3
on conflict (kode, size, warna) do update set gudang = w.gudang + excluded.gudang, updated_at = now();

update public.produksi_batch b set stock_on_save = true
where b.id in (select id from old_batch_plan);

select public.log_history(
  p_action => 'stok-produksi', p_category => 'stok', p_kode => kode, p_nama => null,
  p_snapshot => jsonb_build_object('batch_no', batch_no, 'lokasi', 'gudang',
    'moved', jsonb_agg(jsonb_build_object('size', size, 'warna', warna, 'qty', qty) order by size, warna)),
  p_before => null)
from old_batch_plan where result = 'ready'
group by id, kode, batch_no;

commit;

select count(distinct b.kode_produk) as kode_masuk, coalesce(sum(s.added), 0) as pcs_masuk
from public.batch_stock_synced s join public.produksi_batch b on b.id = s.batch_id;
