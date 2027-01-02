-- Takes back 20270102_finishing_decides_stock.sql. Put the Finance app from before it back as well,
-- or "Masukkan ke Stok Gudang" has nothing to call. Stock that was saved stays as it is, and so does
-- the list of rejected pieces.

begin;

drop function if exists public.settle_finishing_stock(uuid, jsonb);
drop function if exists public.get_finishing_stock(text[], uuid);

notify pgrst, 'reload schema';

commit;
