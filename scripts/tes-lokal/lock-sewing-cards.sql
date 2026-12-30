-- Checks which sewing cards a locked payroll week marks done.
-- Run on the local test database only: psql ... -v ON_ERROR_STOP=1 -f scripts/tes-lokal/lock-sewing-cards.sql
-- Everything is rolled back at the end.

begin;

create function pg_temp.same(p_name text, p_got anyelement, p_want anyelement) returns void language plpgsql as $$
begin
  if p_got is distinct from p_want then
    raise exception 'WRONG %: got %, want %', p_name, p_got, p_want;
  end if;
  raise notice 'ok: %', p_name;
end $$;

create function pg_temp.id(p_n integer) returns uuid language sql as $$
  select ('cccccccc-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid
$$;

create function pg_temp.card(p_n integer) returns text language sql as $$
  select concat_ws(' ', status, coalesce(karyawan_nama, '-')) from public.jahit_cards where id = pg_temp.id(p_n)
$$;

insert into public.karyawan (id, nama, tim) values (pg_temp.id(1), 'ANI', 'jahit'), (pg_temp.id(2), 'BUDI', 'jahit');
insert into public.gajian_minggu (id, tanggal_sabtu) values (pg_temp.id(10), '1999-03-06'), (pg_temp.id(11), '1999-03-13');
insert into public.jahit_cards (id, kode_produk, qty, status, karyawan_id, karyawan_nama, cmt_jahit_kirim_id, assigned_at, created_at) values
  (pg_temp.id(40), 'SCAN', 10, 'ready_finishing', pg_temp.id(1), 'ANI', null, '1999-03-01', '1999-02-05'),
  (pg_temp.id(41), 'SCAN', 10, 'ready_finishing', pg_temp.id(2), 'BUDI', null, '1999-03-01', '1999-02-01'),
  (pg_temp.id(42), 'SCAN', 10, 'belum_assign', null, null, null, null, '1999-02-02'),
  (pg_temp.id(50), 'HAND', 10, 'ready_finishing', pg_temp.id(2), 'BUDI', null, '1999-03-01', '1999-02-01'),
  (pg_temp.id(51), 'HAND', 10, 'belum_assign', pg_temp.id(2), 'BUDI', null, '1999-03-01', '1999-02-02'),
  (pg_temp.id(52), 'HAND', 10, 'belum_assign', null, null, pg_temp.id(99), null, '1999-02-03'),
  (pg_temp.id(53), 'HAND', 10, 'belum_assign', null, null, null, null, '1999-02-04'),
  (pg_temp.id(54), 'HAND', 10, 'ready_finishing', pg_temp.id(1), 'ANI', null, '1999-03-01', '1999-02-05'),
  (pg_temp.id(55), 'HAND', 10, 'belum_assign', null, null, null, null, '1999-02-06'),
  (pg_temp.id(60), 'BIG', 12, 'ready_finishing', pg_temp.id(1), 'ANI', null, '1999-03-01', '1999-02-01'),
  (pg_temp.id(61), 'BIG', 5, 'ready_finishing', pg_temp.id(1), 'ANI', null, '1999-03-01', '1999-02-02'),
  (pg_temp.id(70), 'UNFINISHED', 5, 'ready_finishing', pg_temp.id(1), 'ANI', null, '1999-03-01', '1999-02-01');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select public.save_gaji_jahit(null, jsonb_build_object(
  'gajian_id', pg_temp.id(10), 'karyawan_id', pg_temp.id(1), 'total_upah', 1000,
  'kartu_items', jsonb_build_array(
    jsonb_build_object('kode', 'SCAN', 'jumlah', 10, 'jahit_card_id', pg_temp.id(40)),
    jsonb_build_object('kode', 'HAND', 'jumlah', 20, 'jahit_card_id', null),
    jsonb_build_object('kode', 'BIG', 'jumlah', 8),
    jsonb_build_object('kode', 'UNFINISHED', 'jumlah', 5))));
insert into public.gaji_finishing (gajian_id, items) values (pg_temp.id(10),
  '[{"kode_produk":"SCAN","jumlah":30},{"kode_produk":"HAND","jumlah":20},{"kode_produk":"BIG","jumlah":8}]');
create temp table locked on commit drop as
  select public.finalize_gajian(pg_temp.id(10), 0, '[]', '[]', 1000, '1999-03-06') -> 'kartu_jahit' as r;

select pg_temp.same('the scanned card is done for its own sewer', pg_temp.card(40), 'done ANI');
select pg_temp.same('another sewer''s card with the same code stays to be paid', pg_temp.card(41), 'ready_finishing BUDI');
select pg_temp.same('a scanned entry takes no free card', pg_temp.card(42), 'belum_assign -');
select pg_temp.same('typed work never takes a card handed in by someone else', pg_temp.card(50), 'ready_finishing BUDI');
select pg_temp.same('typed work never takes a card given to someone else', pg_temp.card(51), 'belum_assign BUDI');
select pg_temp.same('typed work never takes a card sent to a CMT vendor', pg_temp.card(52), 'belum_assign -');
select pg_temp.same('typed work takes the sewer''s own card first', pg_temp.card(54), 'done ANI');
select pg_temp.same('then the oldest card nobody holds', pg_temp.card(53), 'done ANI');
select pg_temp.same('and no more than was paid', pg_temp.card(55), 'belum_assign -');
select pg_temp.same('a card bigger than what was paid stays', pg_temp.card(60), 'ready_finishing ANI');
select pg_temp.same('a smaller card that fits is done', pg_temp.card(61), 'done ANI');
select pg_temp.same('a code without finishing this week stays', pg_temp.card(70), 'ready_finishing ANI');
select pg_temp.same('the day the card was given stays', (select assigned_at from public.jahit_cards where id = pg_temp.id(54)), '1999-03-01'::timestamptz);
select pg_temp.same('counts the cards it marked', (select r from locked), '{"updated_cards":3,"kode_synced":["BIG","HAND"]}'::jsonb);

select public.save_gaji_jahit(null, jsonb_build_object(
  'gajian_id', pg_temp.id(11), 'karyawan_id', pg_temp.id(2), 'total_upah', 1000,
  'kartu_items', jsonb_build_array(jsonb_build_object('kode', 'SCAN', 'jumlah', 10, 'jahit_card_id', pg_temp.id(41)))));
select pg_temp.same('the other sewer can be paid the next week', pg_temp.card(41), 'done BUDI');

rollback;
