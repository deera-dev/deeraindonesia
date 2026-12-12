-- Admin: "saya mau ada fitur sold out atau barang udah ga ready lagi dan
-- udah ga bakal ada lagi ... kalau button ini di klik, produk tersebut
-- di hilangkan aja dari list produk active, tapi nanti bisa tetap
-- dilihat, bisa dengan filter atau apapun itu. kalau catalog gapapa
-- muncul aja." — beda dari badge "HABIS" (dihitung otomatis dari
-- stok=0, bisa pulih kapan saja), ini status manual PERMANEN. Produk
-- TETAP ADA (tidak dihapus) -- cuma disembunyikan dari grid utama
-- Admin & picker POS by default (lihat filterAndSortProducts di
-- apps/admin/src/features/produk/utils.js dan
-- apps/pos/src/hooks/useProducts.js). Catalog SENGAJA tidak difilter.
alter table public.products add column if not exists discontinued boolean not null default false;
alter table public.products add column if not exists discontinued_at timestamptz;
