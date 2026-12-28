-- Undo 20261231_save_without_product_name.sql.
-- Kembalikan dulu edge function admin-cmt, admin-produksi, produk-crud ke versi lama, karena versi baru butuh fungsi ini.
begin;

drop function if exists public.save_product(boolean, text, text, text, text, text, jsonb, text, jsonb, integer, text[], jsonb);
drop function if exists public.create_produksi_batch(text, text, jsonb, text[], integer, text, date, integer, jsonb, jsonb, jsonb, integer, text, integer, uuid, text);
drop function if exists public.update_produksi_batch(uuid, text, text, date, integer, jsonb, jsonb, text, text, integer, uuid, text, jsonb, text[]);
drop function if exists public.create_setoran_full(text, text, date, jsonb, integer, text);

drop trigger if exists fill_product_nama_from_kode on public.products;
drop function if exists public.fill_product_nama_from_kode();

notify pgrst, 'reload schema';

commit;
