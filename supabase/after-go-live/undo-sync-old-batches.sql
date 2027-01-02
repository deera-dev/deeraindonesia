-- Takes back sync-old-batches.sql: pieces it put into Gudang that nobody checked yet go out again,
-- and those batches go back to the old way. Pieces that were sold, sent, counted or matched at
-- payroll since then stay as they are.

begin;
set local lock_timeout = '5s';

do $$
begin
  if to_regclass('public.batch_stock_synced') is null then
    raise exception 'Nggak ada yang perlu dibatalin: sync produksi lama belum pernah dijalanin.';
  end if;
end $$;

lock table public.produksi_batch, public.stok_warna in share row exclusive mode;

create temp table old_batch_undo on commit drop as
select s.batch_id, b.batch_no, b.kode_produk as kode, s.size, s.warna, least(y.added, s.unchecked) as qty
from public.batch_stock s
join public.batch_stock_synced y on y.batch_id = s.batch_id and y.size = s.size and y.warna = s.warna
join public.produksi_batch b on b.id = s.batch_id
where least(y.added, s.unchecked) > 0;

delete from public.batch_stock s using public.batch_stock_synced y where y.batch_id = s.batch_id;
update public.produksi_batch b set stock_on_save = false
where b.id in (select batch_id from public.batch_stock_synced);

update public.stok_warna w set gudang = greatest(0, w.gudang - u.qty), updated_at = now()
from (select kode, size, warna, sum(qty)::integer as qty from old_batch_undo group by 1, 2, 3) u
where w.kode = u.kode and w.size = u.size and w.warna = u.warna;

select public.log_history(
  p_action => 'stok-produksi', p_category => 'stok', p_kode => kode, p_nama => null,
  p_snapshot => jsonb_build_object('batch_no', batch_no, 'lokasi', 'gudang',
    'moved', jsonb_agg(jsonb_build_object('size', size, 'warna', warna, 'qty', -qty) order by size, warna)),
  p_before => null)
from old_batch_undo group by batch_id, kode, batch_no;

delete from public.batch_stock_synced;

commit;

select count(*) as sisa_sync from public.batch_stock_synced;
