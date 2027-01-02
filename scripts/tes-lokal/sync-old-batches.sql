-- Checks check-old-batches.sql, sync-old-batches.sql and its undo.
-- Those files commit, so this leaves rows behind: run it on a THROWAWAY copy of the local test database.
-- psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/sync-old-batches.sql

\ir stock-helpers.sql

insert into auth.users (id) values ('aaaaaaaa-0000-4000-8000-000000000001') on conflict do nothing;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false);

create function pg_temp.old(p_kode text, p jsonb, p_days integer default 5) returns uuid language plpgsql as $$
declare v_id uuid;
begin
  v_id := pg_temp.cut(p_kode, p, 'T' || random());
  update public.produksi_batch set tanggal_produksi = current_date - p_days, created_at = now() - make_interval(days => p_days) where id = v_id;
  -- As saving a batch does: the product has the sizes and colors.
  update public.products set
    variants = (select jsonb_agg(distinct jsonb_build_object('size', size, 'harga', 0)) from public.batch_pieces(pg_temp.sizes(p))),
    warna = (select array_agg(distinct warna) from public.batch_pieces(pg_temp.sizes(p)) where warna <> '_')
  where kode = p_kode;
  return v_id;
end $$;
create function pg_temp.put(p_kode text, p_warna text, p_qty integer) returns void language sql as $$
  insert into public.stok_warna (kode, size, warna, gudang) values (p_kode, 'Midi', p_warna, p_qty)
  on conflict (kode, size, warna) do update set gudang = excluded.gudang
$$;

alter table public.produksi_batch alter column stock_on_save set default false;
do $$
declare v_id uuid; v_fin uuid;
begin
  perform pg_temp.old('OLD-OPEN', '{"Midi": {"PINK": 40, "ABU": 10}}');
  -- One color finished and in stock, partly sold; the other at the sewers.
  perform pg_temp.old('OLD-HALF', '{"Midi": {"PINK": 20, "ABU": 10}}');
  v_fin := pg_temp.finishing('OLD-HALF', 20);
  perform pg_temp.masuk(v_fin, 'OLD-HALF', '{"PINK": 20}', 20);
  perform pg_temp.jual('OLD-HALF', 'PINK', 7);
  -- All finished, two lost.
  perform pg_temp.old('OLD-DONE', '{"Midi": {"PINK": 20, "ABU": 2}}');
  v_fin := pg_temp.finishing('OLD-DONE', 22);
  perform pg_temp.masuk(v_fin, 'OLD-DONE', '{"PINK": 20}', 20);
  -- Counted into stock without any finishing.
  perform pg_temp.old('OLD-COUNT', '{"Midi": {"PINK": 20, "ABU": 3}}');
  perform pg_temp.put('OLD-COUNT', 'PINK', 20);
  -- Part of the color came in, under finishing.
  perform pg_temp.old('OLD-PART', '{"Midi": {"PINK": 20, "ABU": 5}}');
  perform pg_temp.finishing('OLD-PART', 12);
  perform pg_temp.put('OLD-PART', 'PINK', 12);
  -- In stock without a color.
  perform pg_temp.old('OLD-NOCOLOR', '{"Midi": {"PINK": 15}}');
  perform pg_temp.put('OLD-NOCOLOR', '_', 15);
  perform pg_temp.old('OLD-AGE', '{"Midi": {"PINK": 8}}', 60);
  perform pg_temp.old('D-121-TUL', '{"Midi": {"PINK": 6, "BIRU": 3}}');
  -- No cards at all, sold out long ago.
  v_id := pg_temp.old('OLD-NOCARD', '{"Midi": {"PINK": 30}}', 120);
  delete from public.jahit_cards where batch_id = v_id;
  -- Cut twice.
  perform pg_temp.old('OLD-TWICE', '{"Midi": {"PINK": 10}}', 40);
  v_fin := pg_temp.finishing('OLD-TWICE', 10);
  perform pg_temp.masuk(v_fin, 'OLD-TWICE', '{"PINK": 10}', 10);
  perform pg_temp.jual('OLD-TWICE', 'PINK', 9);
  perform pg_temp.put('OLD-TWICE', 'PINK', 0);
  perform pg_temp.old('OLD-TWICE', '{"Midi": {"PINK": 12}}', 4);
  -- A color the product no longer has.
  perform pg_temp.old('OLD-GONE', '{"Midi": {"PINK": 7}}');
  update public.products set warna = '{ABU}' where kode = 'OLD-GONE';
end $$;
alter table public.produksi_batch alter column stock_on_save set default true;
-- A new batch of a code that also has an old one still being sewn.
select pg_temp.old('OLD-MIX', '{"Midi": {"PINK": 5}}', 3) \gset mix_
update public.produksi_batch set stock_on_save = false where id = :'mix_old';
delete from public.batch_stock where batch_id = :'mix_old';
update public.stok_warna set gudang = 0 where kode = 'OLD-MIX';
select pg_temp.old('OLD-MIX', '{"Midi": {"PINK": 6}}', 1);

create temp table stock_before as select kode, size, warna, gudang, cideng, tegalgubug, ngorder from public.stok_warna;

\ir ../../supabase/after-go-live/check-old-batches.sql
do $$ begin
  perform pg_temp.same('the check changes nothing', (select count(*)::text from (
    select kode, size, warna, gudang, cideng, tegalgubug, ngorder from public.stok_warna except select * from stock_before) x), '0');
end $$;

\ir ../../supabase/after-go-live/sync-old-batches.sql
do $$ begin
  perform pg_temp.same('nothing arrived yet: all of it goes in', pg_temp.stok('OLD-OPEN'), 'Midi/ABU/10(10) Midi/PINK/40(40)');
  perform pg_temp.same('only the color still being sewn', pg_temp.stok('OLD-HALF'), 'Midi/ABU/10(10) Midi/PINK/13');
  perform pg_temp.same('finished and lost stays lost', pg_temp.stok('OLD-DONE'), 'Midi/PINK/20');
  perform pg_temp.same('in stock without finishing: left alone', pg_temp.stok('OLD-COUNT'), 'Midi/PINK/20');
  perform pg_temp.same('a color that came in partly is left, the other goes in', pg_temp.stok('OLD-PART'), 'Midi/ABU/5(5) Midi/PINK/12');
  perform pg_temp.same('stock without a color counts', pg_temp.stok('OLD-NOCOLOR'), 'Midi/_/15');
  perform pg_temp.same('too old', pg_temp.stok('OLD-AGE'), '');
  perform pg_temp.same('D-121 Biru stays out', pg_temp.stok('D-121-TUL'), 'Midi/PINK/6(6)');
  perform pg_temp.same('no cards', pg_temp.stok('OLD-NOCARD'), '');
  perform pg_temp.same('cut twice, first one short: left alone', pg_temp.stok('OLD-TWICE'), '');
  perform pg_temp.same('a color the product lost', pg_temp.stok('OLD-GONE'), '');
  perform pg_temp.same('beside a new batch', pg_temp.stok('OLD-MIX'), 'Midi/PINK/11(11)');
end $$;

create temp table stock_synced as select kode, size, warna, gudang from public.stok_warna;
\ir ../../supabase/after-go-live/sync-old-batches.sql
do $$ declare v_fin uuid; v_id uuid; begin
  perform pg_temp.same('a second run adds nothing', (select count(*)::text from (
    select kode, size, warna, gudang from public.stok_warna except select * from stock_synced) x), '0');
  -- Payroll on Saturday
  v_fin := pg_temp.finishing('OLD-OPEN', 48);
  perform pg_temp.same('payroll only matches', pg_temp.masuk(v_fin, 'OLD-OPEN', '{"PINK": 38, "ABU": 10}', 38) || ' ' || pg_temp.stok('OLD-OPEN'),
    '2 Midi/ABU/10 Midi/PINK/38');
  v_fin := pg_temp.finishing('OLD-HALF', 10);
  perform pg_temp.same('also the rest of a batch', pg_temp.masuk(v_fin, 'OLD-HALF', '{"ABU": 10}', 10) || ' ' || pg_temp.stok('OLD-HALF'),
    '1 Midi/ABU/10 Midi/PINK/13');
  v_fin := pg_temp.finishing('OLD-PART', 13);
  perform pg_temp.same('an unclear color still gets its rest at payroll', pg_temp.masuk(v_fin, 'OLD-PART', '{"PINK": 13}', 8) || '', '1');
  v_fin := pg_temp.finishing('OLD-AGE', 8);
  perform pg_temp.same('a batch left out keeps the old way', pg_temp.masuk(v_fin, 'OLD-AGE', '{"PINK": 8}', 8) || ' ' || pg_temp.stok('OLD-AGE'), '1 Midi/PINK/8');
  perform pg_temp.jual('D-121-TUL', 'PINK', 2);
end $$;

\ir ../../supabase/after-go-live/undo-sync-old-batches.sql
do $$ declare v_fin uuid; begin
  perform pg_temp.same('undo keeps what payroll matched', pg_temp.stok('OLD-OPEN'), 'Midi/ABU/10 Midi/PINK/38');
  perform pg_temp.same('undo takes unchecked pieces out, sold ones stay sold', pg_temp.stok('D-121-TUL'), '');
  perform pg_temp.same('undo leaves a new batch alone', pg_temp.stok('OLD-MIX'), 'Midi/PINK/6(6)');
  v_fin := pg_temp.finishing('D-121-TUL', 6);
  perform pg_temp.same('after the undo payroll adds the rest the old way',
    pg_temp.masuk(v_fin, 'D-121-TUL', '{"PINK": 6}', 6) || ' ' || pg_temp.stok('D-121-TUL'), '1 Midi/PINK/4');
end $$;
