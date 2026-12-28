-- Undo drop-product-name.sql: kolom nama, isinya, fungsi dan view kembali seperti sebelum dihapus.
-- Produk yang dibuat setelah penghapusan mendapat kode sebagai nama.
begin;

set local lock_timeout = '5s';

do $$
begin
  if to_regclass('deera_backup.product_name') is null then
    raise exception 'Backup nama produk tidak ada, jadi tidak ada yang bisa dikembalikan.';
  end if;
end;
$$;

alter table public.products add column nama text not null default '';
alter table public.produksi_batch add column nama_produk text;
alter table public.jahit_cards add column nama_produk text;
alter table public.cmt_jahit_kirim add column nama_produk text;
alter table public.cmt_setoran_full add column nama_produk text;
alter table public.gaji_qc add column nama_produk text;
alter table public.sampel_kiriman_item add column nama text;

update public.products t set nama = coalesce(
  (select nullif(b.nama, '') from deera_backup.product_name b where b.table_name = 'products' and b.row_id = t.id),
  t.kode
);
update public.produksi_batch t set nama_produk = b.nama
from deera_backup.product_name b where b.table_name = 'produksi_batch' and b.row_id = t.id;
update public.jahit_cards t set nama_produk = b.nama
from deera_backup.product_name b where b.table_name = 'jahit_cards' and b.row_id = t.id;
update public.cmt_jahit_kirim t set nama_produk = b.nama
from deera_backup.product_name b where b.table_name = 'cmt_jahit_kirim' and b.row_id = t.id;
update public.cmt_setoran_full t set nama_produk = b.nama
from deera_backup.product_name b where b.table_name = 'cmt_setoran_full' and b.row_id = t.id;
update public.gaji_qc t set nama_produk = b.nama
from deera_backup.product_name b where b.table_name = 'gaji_qc' and b.row_id = t.id;
update public.sampel_kiriman_item t set nama = b.nama
from deera_backup.product_name b where b.table_name = 'sampel_kiriman_item' and b.row_id = t.id;

do $$
declare
  v_object record;
begin
  for v_object in
    select name, definition from deera_backup.product_name_object
    where name <> 'public.products_public' order by position
  loop
    execute v_object.definition;
  end loop;

  execute 'drop view if exists public.products_public';
  execute 'create view public.products_public as '
    || (select definition from deera_backup.product_name_object where name = 'public.products_public');
end;
$$;

revoke insert, update, delete, truncate, references, trigger
  on public.products_public from anon, authenticated;
grant select on public.products_public to anon, authenticated;

create or replace function public.fill_product_nama_from_kode()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if nullif(btrim(new.nama), '') is null then
    new.nama := new.kode;
  elsif tg_op = 'UPDATE' and new.kode <> old.kode and new.nama = old.kode then
    new.nama := new.kode;
  end if;
  return new;
end;
$$;

drop trigger if exists fill_product_nama_from_kode on public.products;
create trigger fill_product_nama_from_kode
  before insert or update of kode, nama on public.products
  for each row execute function public.fill_product_nama_from_kode();

drop table deera_backup.product_name;
drop table deera_backup.product_name_object;

notify pgrst, 'reload schema';

commit;

select count(*) as produk, count(*) filter (where nama <> kode) as produk_dengan_nama_sendiri
from public.products;
