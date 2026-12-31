-- Checks that a new production batch fills Gudang once, whatever happens to it afterwards.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/production-fills-stock.sql
-- Everything is rolled back at the end.

begin;

\ir stock-helpers.sql

insert into auth.users (id) values ('aaaaaaaa-0000-4000-8000-000000000001') on conflict do nothing;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', true);
do $$ begin execute format('grant usage on schema %s to authenticated', pg_my_temp_schema()::regnamespace); end $$;
set local role authenticated;

do $$
declare
  v_id uuid;
  v_fin uuid;
  v_t uuid;
  v_sale uuid;
begin
  -- Saving, saving again, editing
  v_id := pg_temp.cut('TES-P1', '{"Midi": {"PINK": 10, "ABU": 9}}');
  perform pg_temp.same('a new batch is in Gudang, unchecked', pg_temp.stok('TES-P1'), 'Midi/ABU/9(9) Midi/PINK/10(10)');
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 10, "ABU": 9}}');
  perform pg_temp.same('saving it again adds nothing', pg_temp.stok('TES-P1'), 'Midi/ABU/9(9) Midi/PINK/10(10)');
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 12, "ABU": 7}, "Gamis": {"PINK": 3}}');
  perform pg_temp.same('an edit moves the difference', pg_temp.stok('TES-P1'), 'Gamis/PINK/3(3) Midi/ABU/7(7) Midi/PINK/12(12)');
  perform pg_temp.edit(v_id, '{"Gamis": {"PINK": 12, "ABU": 7}}');
  perform pg_temp.same('another size takes the pieces along', pg_temp.stok('TES-P1'), 'Gamis/ABU/7(7) Gamis/PINK/12(12)');
  perform pg_temp.edit(v_id, '{"Gamis": {"PINK": 12, "ABU": 7}}', 'TES-P1B');
  perform pg_temp.same('another code too', pg_temp.stok('TES-P1B') || '|' || pg_temp.stok('TES-P1'), 'Gamis/ABU/7(7) Gamis/PINK/12(12)|');
  update public.products set kode = 'TES-P1C' where kode = 'TES-P1B';
  perform pg_temp.same('a code renamed in Produk keeps its stock', pg_temp.stok('TES-P1C') || '|' || pg_temp.stok('TES-P1B'), 'Gamis/ABU/7(7) Gamis/PINK/12(12)|');
  update public.products set kode = 'TES-P1B' where kode = 'TES-P1C';
  perform public.rename_produk_warna('TES-P1B', 'PINK', 'FUCHSIA');
  perform pg_temp.same('a renamed color is not added again', pg_temp.stok('TES-P1B'), 'Gamis/ABU/7(7) Gamis/FUCHSIA/12(12)');
  perform public.delete_product_cascade('TES-P1B', 'produksi');
  perform pg_temp.same('deleting takes everything out', pg_temp.stok('TES-P1B')
    || (select count(*) from public.batch_stock where batch_id = v_id), '0');

  -- Edits after pieces left
  v_id := pg_temp.cut('TES-P2', '{"Midi": {"PINK": 10}}');
  perform public.approve_transfer(pg_temp.kirim('TES-P2', 'PINK', 8));
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 5}}');
  perform pg_temp.same('stock never goes below zero', pg_temp.stok('TES-P2'), 'Midi/PINK/0+8');
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 9}}');
  perform pg_temp.same('what could not be taken out is not added twice', pg_temp.stok('TES-P2'), 'Midi/PINK/1+8(1)');
  insert into public.products (kode) values ('TES-P2B');
  v_id := pg_temp.cut('TES-P2C', '{"Midi": {"PINK": 6}}');
  update public.produksi_batch set kode_produk = 'TES-P2B' where id = v_id;
  perform pg_temp.same('a batch moved to another code takes its own pieces', pg_temp.stok('TES-P2B') || '|' || pg_temp.stok('TES-P2C'), 'Midi/PINK/6(6)|');
  v_id := pg_temp.cut('TES-P3', '{"Midi": {"PINK": 10}}');
  perform pg_temp.jual('TES-P3', 'PINK', 4);
  perform pg_temp.edit(v_id, '{"Midi": {"ABU": 10}}');
  perform pg_temp.same('a swapped color never makes more pieces than were cut', pg_temp.stok('TES-P3'), 'Midi/ABU/6(6)');

  -- What confirms by leaving Gudang
  v_id := pg_temp.cut('TES-P4', '{"Midi": {"PINK": 40}}');
  v_t := pg_temp.kirim('TES-P4', 'PINK', 20);
  perform pg_temp.same('a transfer that waits confirms nothing', pg_temp.stok('TES-P4'), 'Midi/PINK/40(40)');
  update public.transfers set status = 'rejected' where id = v_t;
  perform pg_temp.same('a refused one neither', pg_temp.stok('TES-P4'), 'Midi/PINK/40(40)');
  perform public.approve_transfer(pg_temp.kirim('TES-P4', 'PINK', 20));
  perform pg_temp.same('an approved one confirms its pieces', pg_temp.stok('TES-P4'), 'Midi/PINK/20+20(20)');
  perform public.approve_transfer(pg_temp.kirim('TES-P4', 'PINK', 5, 'cideng', 'gudang'));
  perform pg_temp.same('pieces that come back stay confirmed', pg_temp.stok('TES-P4'), 'Midi/PINK/25+15(20)');
  v_fin := pg_temp.finishing('TES-P4', 38);
  perform pg_temp.same('payroll confirms the total, not on top', pg_temp.masuk(v_fin, 'TES-P4', '{"PINK": 38}'), '1');
  perform pg_temp.same('and takes off what is short', pg_temp.stok('TES-P4'), 'Midi/PINK/23+15');
  perform pg_temp.same('a second press changes nothing', pg_temp.masuk(v_fin, 'TES-P4', '{"PINK": 38}', 38), '0');
  perform pg_temp.same('not even typed by hand', pg_temp.stok('TES-P4'), 'Midi/PINK/23+15');
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 38}}');
  perform pg_temp.same('correcting the batch afterwards takes nothing off again', pg_temp.stok('TES-P4'), 'Midi/PINK/23+15');

  v_id := pg_temp.cut('TES-P5', '{"Midi": {"PINK": 20, "ABU": 20}}');
  perform public.approve_transfer(pg_temp.kirim('TES-P5', '_', 25, p_aggregate => true));
  perform pg_temp.same('a transfer without colors confirms the colors it takes', pg_temp.stok('TES-P5'), 'Midi/PINK/15(15) Midi/_/0+25');
  perform pg_temp.masuk(pg_temp.finishing('TES-P5', 40), 'TES-P5', '{"PINK": 20, "ABU": 20}', 20);
  perform pg_temp.same('payroll after it adds nothing', pg_temp.stok('TES-P5'), 'Midi/PINK/15 Midi/_/0+25');

  v_id := pg_temp.cut('TES-P6', '{"Midi": {"PINK": 10}}');
  v_sale := pg_temp.jual('TES-P6', 'PINK', 3);
  perform pg_temp.same('a sale from Gudang confirms too', pg_temp.stok('TES-P6'), 'Midi/PINK/7(7)');
  perform public.delete_sale_with_stok(v_sale);
  perform pg_temp.same('an undone sale brings the piece back', pg_temp.stok('TES-P6'), 'Midi/PINK/10(7)');
  perform pg_temp.masuk(pg_temp.finishing('TES-P6', 10), 'TES-P6', '{"PINK": 10}', 10);
  perform pg_temp.same('payroll that matches changes no stock', pg_temp.stok('TES-P6'), 'Midi/PINK/10');

  -- Payroll
  v_id := pg_temp.cut('TES-P7', '{"Midi": {"PINK": 10, "ABU": 9}}');
  v_fin := pg_temp.finishing('TES-P7', 10);
  perform pg_temp.same('more than was finished is refused', pg_temp.masuk(v_fin, 'TES-P7', '{"PINK": 10, "ABU": 9}'),
    'TES-P7: barisnya 19 pcs, padahal yang difinishing 10 pcs. Hapus baris yang belum selesai, atau kurangi jumlahnya kalau ada yang rusak.');
  perform pg_temp.same('and leaves everything as it was', pg_temp.stok('TES-P7'), 'Midi/ABU/9(9) Midi/PINK/10(10)');
  perform pg_temp.masuk(v_fin, 'TES-P7', '{"PINK": 10}');
  perform pg_temp.same('a color that is not finished waits', pg_temp.stok('TES-P7'), 'Midi/ABU/9(9) Midi/PINK/10');
  perform pg_temp.masuk(pg_temp.finishing('TES-P7', 9), 'TES-P7', '{"ABU": 7}');
  perform pg_temp.same('broken pieces leave Gudang', pg_temp.stok('TES-P7'), 'Midi/ABU/7 Midi/PINK/10');
  perform pg_temp.same('and the card is done', (select string_agg(status, ' ') from public.jahit_cards where batch_id = v_id), 'done done');
  v_id := pg_temp.cut('TES-P8', '{"Midi": {"PINK": 10}}');
  delete from public.jahit_cards where batch_id = v_id;
  perform pg_temp.masuk(pg_temp.finishing('TES-P8', 9), 'TES-P8', '{"PINK": "9"}', 9);
  perform pg_temp.same('a row typed by hand is compared too', pg_temp.stok('TES-P8'), 'Midi/PINK/9');
  v_id := pg_temp.cut('TES-P9', '{"Midi": {"PINK": 10}}');
  perform pg_temp.masuk(pg_temp.finishing('TES-P9', 12), 'TES-P9', '{"PINK": 12}', 12);
  perform pg_temp.same('never more than was cut', pg_temp.stok('TES-P9'), 'Midi/PINK/10');

  -- Stock count
  v_id := pg_temp.cut('TES-Q1', '{"Midi": {"PINK": 10, "ABU": 9}}');
  perform public.save_stock_count('[{"kode": "TES-Q1", "size": "Midi", "warna": "PINK", "before": {"gudang": 10}, "after": {"gudang": 8}}]',
    '[{"kode": "TES-Q1", "size": "Midi", "warna": "PINK"}, {"kode": "TES-Q1", "size": "Midi", "warna": "ABU"}]');
  perform pg_temp.same('a count settles what was counted', pg_temp.stok('TES-Q1'), 'Midi/ABU/9 Midi/PINK/8');
  perform pg_temp.masuk(pg_temp.finishing('TES-Q1', 19), 'TES-Q1', '{"PINK": 10, "ABU": 9}', 10);
  perform pg_temp.same('payroll leaves the count alone', pg_temp.stok('TES-Q1'), 'Midi/ABU/9 Midi/PINK/8');
  perform pg_temp.edit(v_id, '{"Midi": {"PINK": 8, "ABU": 11}}');
  perform pg_temp.same('and so does an edit of the batch', pg_temp.stok('TES-Q1'), 'Midi/ABU/9 Midi/PINK/8');
  v_id := pg_temp.cut('TES-Q2', '{"Midi": {"PINK": 10}}');
  perform public.save_stock_count('[]', '[{"kode": "TES-Q2", "size": "Midi", "warna": "PINK"}]');
  perform pg_temp.same('a count that matched settles without a change', pg_temp.stok('TES-Q2'), 'Midi/PINK/10');

  -- Vendors
  v_id := pg_temp.cut('TES-V1', '{"Midi": {"PINK": 10}}');
  perform public.create_setoran_full('Vendor', 'TES-V1', '1999-01-02', '[{"size": "Midi", "warna": "PINK", "qty": 6}]', 1, null);
  perform pg_temp.same('a full vendor hand-in is not added a second time', pg_temp.stok('TES-V1'), 'Midi/PINK/10(4)');
  perform public.create_setoran_full('Vendor', 'TES-V1', '1999-01-02', '[{"size": "Midi", "warna": "PINK", "qty": 6}]', 1, null);
  perform pg_temp.same('only what the batch did not have is', pg_temp.stok('TES-V1'), 'Midi/PINK/12');
  perform pg_temp.same('and the log says so', (select string_agg(qty_ditambahkan::text, ' ' order by qty_ditambahkan) from public.stok_masuk_log where kode = 'TES-V1'), '0 2');
  v_id := pg_temp.cut('TES-V2', '{"Midi": {"PINK": 10}}');
  perform public.create_kirim_cmt_jahit('K-TES', 'Vendor', '1999-01-02', null, 1, null, jsonb_build_array(jsonb_build_object(
    'kode_produk', 'TES-V2', 'size', 'Midi', 'warna', 'PINK', 'qty', 10, 'cardIds',
    (select jsonb_agg(id) from public.jahit_cards where batch_id = v_id))));
  perform pg_temp.same('sending the sewing out moves no stock', pg_temp.stok('TES-V2'), 'Midi/PINK/10(10)');
  perform public.apply_finishing_stock_intake(pg_temp.finishing('TES-V2', 8), (select jsonb_agg(jsonb_build_object('kode', 'TES-V2',
    'size', 'Midi', 'warna', 'PINK', 'qtyKartu', 8, 'qtyDitambahkan', 0, 'cmtKirimId', id)) from public.cmt_jahit_kirim where kode_produk = 'TES-V2'));
  perform pg_temp.same('two that never came back leave Gudang', pg_temp.stok('TES-V2') || ' ' || (select status from public.cmt_jahit_kirim where kode_produk = 'TES-V2'), 'Midi/PINK/8 selesai');
end $$;

reset role;

-- Batches from before, alone and beside a new one
do $$
declare v_old uuid; v_id uuid; v_fin uuid;
begin
  alter table public.produksi_batch alter column stock_on_save set default false;
  v_old := pg_temp.cut('TES-R1', '{"Midi": {"PINK": 10}}', 'LAMA');
  alter table public.produksi_batch alter column stock_on_save set default true;
  perform pg_temp.edit(v_old, '{"Midi": {"PINK": 12}}');
  perform pg_temp.same('an older batch fills nothing by itself', pg_temp.stok('TES-R1'), '');
  perform pg_temp.masuk(pg_temp.finishing('TES-R1', 12), 'TES-R1', '{"PINK": 12}', 12);
  perform pg_temp.same('its pieces go in with payroll as before', pg_temp.stok('TES-R1'), 'Midi/PINK/12');
  v_id := pg_temp.cut('TES-R1', '{"Midi": {"PINK": 20}}', 'BARU');
  perform pg_temp.same('a new batch of the same code comes on top', pg_temp.stok('TES-R1'), 'Midi/PINK/32(20)');
  perform public.approve_transfer(pg_temp.kirim('TES-R1', 'PINK', 15));
  perform pg_temp.same('older pieces are taken to leave first', pg_temp.stok('TES-R1'), 'Midi/PINK/17+15(17)');

  alter table public.produksi_batch alter column stock_on_save set default false;
  v_old := pg_temp.cut('TES-R2', '{"Midi": {"PINK": 10}}', 'LAMA');
  alter table public.produksi_batch alter column stock_on_save set default true;
  v_id := pg_temp.cut('TES-R2', '{"Midi": {"ABU": 9}}', 'BARU');
  perform pg_temp.same('more than was finished stays refused', pg_temp.masuk(pg_temp.finishing('TES-R2', 9), 'TES-R2', '{"PINK": 10}', 10),
    'TES-R2: yang dimasukkan 10 pcs, padahal yang difinishing 9 pcs. Hapus atau kurangi baris yang lebih.');
  perform pg_temp.masuk(pg_temp.finishing('TES-R2', 10), 'TES-R2', '{"PINK": 10}', 10);
  perform pg_temp.same('new pieces that wait do not block the old ones', pg_temp.stok('TES-R2'), 'Midi/ABU/9(9) Midi/PINK/10');
end $$;

rollback;
