-- Harga jual tidak lagi terbaca tanpa login: view publik Catalog membuang `harga` dari variants.
-- Sudah dijalankan di production 27 Des 2026 lewat SQL Editor. Data products tidak berubah.
create or replace view public.products_public as
select
  kode, nama, bahan, image, video, seri_warna, detail,
  case
    when jsonb_typeof(variants) = 'array' then (
      select coalesce(jsonb_agg(v.item - 'harga' order by v.ord), '[]'::jsonb)
      from jsonb_array_elements(products.variants) with ordinality as v(item, ord)
    )
    else '[]'::jsonb
  end as variants,
  warna, warna_images, position, created_at
from public.products;

revoke insert, update, delete, truncate, references, trigger
  on public.products_public from anon, authenticated;
grant select on public.products_public to anon, authenticated;
