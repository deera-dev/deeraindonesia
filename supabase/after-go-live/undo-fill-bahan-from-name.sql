-- Undo fill-bahan-from-name.sql. Bahan yang sudah diubah lagi oleh orang setelah itu tidak disentuh.
begin;

update public.products p
set bahan = f.old_bahan
from deera_backup.product_bahan_fill f
where f.product_id = p.id
  and p.bahan = f.new_bahan;

drop table deera_backup.product_bahan_fill;

commit;
