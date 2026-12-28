-- Pindahkan nama lama ke kolom bahan, khusus produk yang bahannya kosong dan namanya bukan sekadar kode.
-- Hanya dijalankan kalau Denny setuju. Bahan lama disimpan di skema deera_backup.
-- Undo: undo-fill-bahan-from-name.sql
begin;

set local lock_timeout = '5s';

create schema if not exists deera_backup;
revoke all on schema deera_backup from public, anon, authenticated;

create table deera_backup.product_bahan_fill (
  product_id uuid primary key,
  kode text not null,
  old_bahan text,
  new_bahan text not null,
  saved_at timestamptz not null default now()
);
alter table deera_backup.product_bahan_fill enable row level security;

insert into deera_backup.product_bahan_fill (product_id, kode, old_bahan, new_bahan)
select id, kode, bahan, btrim(nama)
from public.products
where nullif(btrim(bahan), '') is null
  and upper(btrim(nama)) not in ('', upper(kode));

update public.products p
set bahan = f.new_bahan
from deera_backup.product_bahan_fill f
where f.product_id = p.id;

commit;

select kode, new_bahan as bahan_baru
from deera_backup.product_bahan_fill
order by kode;
