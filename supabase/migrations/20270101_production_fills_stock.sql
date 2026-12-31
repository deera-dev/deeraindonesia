-- A new production batch fills Gudang as soon as it is saved. Editing the batch moves only the
-- difference, and payroll or a stock count confirms the pieces later.
-- Everything hangs on triggers, so stock and batch are saved together or not at all, whichever
-- screen or function saves them. Batches from before this file keep the old way: their pieces go
-- in with "Masukkan ke Stok Gudang".
-- Works with the apps from before and after this change, in any order.
-- Undo: supabase/after-go-live/undo-production-fills-stock.sql

begin;
set local lock_timeout = '5s';

-- Stops when the function replaced below is not the one this file was written for.
do $$
begin
  if not exists (
    select 1 from pg_proc
    where oid = to_regprocedure('public.apply_finishing_stock_intake(uuid, jsonb)')
      and (md5(regexp_replace(regexp_replace(prosrc, '--[^\n]*', '', 'g'), '\s', '', 'g')) = 'fa83059040bec2a9dfcdbc5d3089cc0b'
        or prosrc like '%batch_stock_links%')) then
    raise exception 'BERHENTI, belum ada yang diubah: fungsi apply_finishing_stock_intake di server beda dari yang aku kenal.';
  end if;
end $$;

-- False for every batch that exists now, true for the ones made from here on.
alter table public.produksi_batch add column if not exists stock_on_save boolean not null default false;
alter table public.produksi_batch alter column stock_on_save set default true;

create table if not exists public.batch_stock (
  batch_id uuid not null references public.produksi_batch(id) on delete cascade,
  size text not null,
  warna text not null,
  qty integer not null check (qty >= 0),              -- pieces the batch record has
  in_stock integer not null check (in_stock >= 0),    -- pieces it put in stock, minus what turned out missing
  unchecked integer not null check (unchecked >= 0),  -- pieces in Gudang that nobody confirmed yet
  counted_at timestamptz,                             -- settled by a stock count: the batch no longer moves it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (batch_id, size, warna)
);
alter table public.batch_stock enable row level security;
drop policy if exists batch_stock_select on public.batch_stock;
drop policy if exists batch_stock_update on public.batch_stock;
create policy batch_stock_select on public.batch_stock for select to authenticated using (true);
create policy batch_stock_update on public.batch_stock for update to authenticated using (true) with check (true);
revoke all on public.batch_stock from anon, authenticated;
grant select, update on public.batch_stock to authenticated;
grant all on public.batch_stock to service_role;

-- Holds the stock rows of some codes. A sale locks its rows in the order of the receipt, so waiting
-- for one while holding another could make both wait forever. This side lets go and tries again, so
-- it is never the sale that fails.
create or replace function public.hold_stock_rows(p_kodes text[])
returns void
language plpgsql
security invoker
set search_path = public
set lock_timeout = '300ms'
as $$
begin
  for v_try in 1..15 loop
    begin
      perform 1 from public.stok_warna w where w.kode = any (p_kodes) order by w.id for update;
      return;
    exception when lock_not_available or deadlock_detected then
      perform pg_sleep(0.05 * random());
    end;
  end loop;
  raise exception 'Stok % lagi dipakai buat transaksi lain. Tunggu sebentar, terus coba lagi.', array_to_string(p_kodes, ', ');
end;
$$;

create or replace function public.move_batch_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kode text := new.kode_produk;
  v_row record;
  v_room integer;
  v_move integer;
  v_moved jsonb := '[]'::jsonb;
begin
  if tg_op = 'UPDATE' and new.kode_produk <> old.kode_produk then
    if exists (select 1 from public.products p where p.kode = old.kode_produk) then
      -- Moved to another code while its old code stays: only this batch's pieces go along.
      perform public.take_batch_stock_back(new.id, old.kode_produk);
    else
      -- The code was renamed: all its stock goes along, or it would stay behind under a dead code.
      update public.stok_warna w set kode = v_kode, updated_at = now()
      where w.kode = old.kode_produk
        and not exists (
          select 1 from public.stok_warna o where o.kode = v_kode and o.size = w.size and o.warna = w.warna);
    end if;
  end if;

  perform public.hold_stock_rows(array[v_kode]);

  -- Less or gone first. Pieces that were sold or sent on stay counted, so stock never goes below zero.
  for v_row in
    select s.size, s.warna, s.qty, s.in_stock, s.unchecked, s.counted_at, coalesce(t.qty, 0) as want,
           coalesce(w.gudang, 0) as gudang
    from public.batch_stock s
    left join public.batch_pieces(new.sizes) t on t.size = s.size and t.warna = s.warna
    left join public.stok_warna w on w.kode = v_kode and w.size = s.size and w.warna = s.warna
    where s.batch_id = new.id and coalesce(t.qty, 0) < s.qty
    order by s.size, s.warna
  loop
    v_move := case when v_row.counted_at is null
      then least(greatest(0, v_row.in_stock - v_row.want), v_row.gudang) else 0 end;
    update public.batch_stock s
    set qty = v_row.want, in_stock = s.in_stock - v_move,
        unchecked = greatest(0, s.unchecked - v_move), updated_at = now()
    where s.batch_id = new.id and s.size = v_row.size and s.warna = v_row.warna;
    continue when v_move = 0;
    update public.stok_warna w set gudang = w.gudang - v_move, updated_at = now()
    where w.kode = v_kode and w.size = v_row.size and w.warna = v_row.warna;
    v_moved := v_moved || jsonb_build_object('size', v_row.size, 'warna', v_row.warna, 'qty', -v_move);
  end loop;

  -- A batch never has more pieces in stock than it was cut for, also when a color was swapped
  -- after some of it was sold.
  select coalesce((select sum(t.qty) from public.batch_pieces(new.sizes) t), 0)
       - coalesce((select sum(s.in_stock) from public.batch_stock s where s.batch_id = new.id), 0)
    into v_room;

  for v_row in
    select t.size, t.warna, t.qty as want, coalesce(s.qty, 0) as qty, coalesce(s.in_stock, 0) as in_stock, s.counted_at
    from public.batch_pieces(new.sizes) t
    left join public.batch_stock s on s.batch_id = new.id and s.size = t.size and s.warna = t.warna
    where t.qty > coalesce(s.qty, 0)
    order by t.size, t.warna
  loop
    v_move := case when v_row.counted_at is null
      then greatest(0, least(v_row.want - v_row.qty, v_row.want - v_row.in_stock, v_room)) else 0 end;
    insert into public.batch_stock as s (batch_id, size, warna, qty, in_stock, unchecked)
    values (new.id, v_row.size, v_row.warna, v_row.want, v_move, v_move)
    on conflict (batch_id, size, warna) do update
      set qty = excluded.qty, in_stock = s.in_stock + excluded.in_stock,
          unchecked = s.unchecked + excluded.unchecked, updated_at = now();
    continue when v_move = 0;
    insert into public.stok_warna (kode, size, warna, gudang)
    values (v_kode, v_row.size, v_row.warna, v_move)
    on conflict (kode, size, warna) do update set gudang = stok_warna.gudang + excluded.gudang, updated_at = now();
    v_room := v_room - v_move;
    v_moved := v_moved || jsonb_build_object('size', v_row.size, 'warna', v_row.warna, 'qty', v_move);
  end loop;

  delete from public.batch_stock s where s.batch_id = new.id and s.qty = 0 and s.in_stock = 0;

  if v_moved <> '[]'::jsonb then
    perform public.log_history(
      p_action => 'stok-produksi', p_category => 'stok', p_kode => v_kode, p_nama => null,
      p_snapshot => jsonb_build_object('batch_no', new.batch_no, 'lokasi', 'gudang', 'moved', v_moved),
      p_before => null);
  end if;
  return null;
end;
$$;

-- The pieces of a batch per size and color, as the sizes column has them.
create or replace function public.batch_pieces(p_sizes jsonb)
returns table (size text, warna text, qty integer)
language sql
immutable
set search_path = public
as $$
  select s ->> 'size', coalesce(nullif(w ->> 'warna', ''), '_'),
         sum(greatest(0, coalesce(nullif(w ->> 'qty', '')::numeric, 0)))::integer
  from jsonb_array_elements(coalesce(p_sizes, '[]'::jsonb)) s
  cross join lateral jsonb_array_elements(coalesce(s -> 'warna', '[]'::jsonb)) w
  where nullif(s ->> 'size', '') is not null
  group by 1, 2
  having sum(greatest(0, coalesce(nullif(w ->> 'qty', '')::numeric, 0))) > 0
$$;

create or replace function public.take_batch_stock_back(p_batch_id uuid, p_kode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
begin
  perform public.hold_stock_rows(array[p_kode]);
  for v_row in
    delete from public.batch_stock s where s.batch_id = p_batch_id returning s.size, s.warna, s.in_stock
  loop
    update public.stok_warna w
    set gudang = w.gudang - least(w.gudang, v_row.in_stock), updated_at = now()
    where w.kode = p_kode and w.size = v_row.size and w.warna = v_row.warna and v_row.in_stock > 0;
  end loop;
end;
$$;

create or replace function public.drop_batch_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.take_batch_stock_back(old.id, old.kode_produk);
  return old;
end;
$$;

-- What leaves Gudang is confirmed by leaving: a transfer once it is approved, a sale, goods sent.
-- Older pieces of the same size and color are taken to leave first.
create or replace function public.confirm_batch_stock_that_left()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
  v_left integer;
begin
  if tg_op = 'DELETE' then
    update public.batch_stock s set in_stock = 0, unchecked = 0, updated_at = now()
    from public.produksi_batch b
    where b.id = s.batch_id and b.kode_produk = old.kode and s.size = old.size and s.warna = old.warna;
    return null;
  end if;

  -- A renamed color keeps its pieces, so the batch that is renamed next finds nothing to move.
  if new.warna is distinct from old.warna then
    update public.batch_stock s set warna = new.warna, updated_at = now()
    from public.produksi_batch b
    where b.id = s.batch_id and b.kode_produk = new.kode and s.size = new.size and s.warna = old.warna
      and not exists (
        select 1 from public.batch_stock o
        where o.batch_id = s.batch_id and o.size = s.size and o.warna = new.warna);
  end if;

  if new.gudang < old.gudang then
    begin
      select coalesce(sum(s.unchecked), 0) - new.gudang into v_left
      from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
      where b.kode_produk = new.kode and s.size = new.size and s.warna = new.warna and s.unchecked > 0;
      if v_left > 0 then
        for v_row in
          select s.batch_id, s.unchecked
          from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
          where b.kode_produk = new.kode and s.size = new.size and s.warna = new.warna and s.unchecked > 0
          order by s.created_at, s.batch_id
        loop
          exit when v_left <= 0;
          update public.batch_stock s
          set unchecked = s.unchecked - least(v_left, v_row.unchecked), updated_at = now()
          where s.batch_id = v_row.batch_id and s.size = new.size and s.warna = new.warna;
          v_left := v_left - v_row.unchecked;
        end loop;
      end if;
    exception when others then
      -- A sale or transfer must never fail over this bookkeeping.
      raise warning 'confirm_batch_stock_that_left: %', sqlerrm;
    end;
  end if;
  return null;
end;
$$;

-- A vendor that hands in finished goods adds them to stock. Pieces the batch already put there
-- are confirmed instead of added a second time.
create or replace function public.vendor_goods_already_in_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
  v_left integer := new.qty_ditambahkan;
  v_part integer;
begin
  for v_row in
    select s.batch_id, s.unchecked
    from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
    where b.kode_produk = new.kode and s.size = new.size and s.warna = new.warna and s.unchecked > 0
    order by s.created_at, s.batch_id
  loop
    exit when v_left <= 0;
    v_part := least(v_left, v_row.unchecked);
    update public.batch_stock s set unchecked = s.unchecked - v_part, updated_at = now()
    where s.batch_id = v_row.batch_id and s.size = new.size and s.warna = new.warna;
    v_left := v_left - v_part;
  end loop;
  if v_left < new.qty_ditambahkan then
    update public.stok_warna w set gudang = greatest(0, w.gudang - (new.qty_ditambahkan - v_left)), updated_at = now()
    where w.kode = new.kode and w.size = new.size and w.warna = new.warna;
    new.qty_ditambahkan := v_left;
  end if;
  return new;
end;
$$;

drop trigger if exists move_batch_stock on public.produksi_batch;
create trigger move_batch_stock
  after insert or update of sizes, kode_produk on public.produksi_batch
  for each row when (new.stock_on_save) execute function public.move_batch_stock();
drop trigger if exists drop_batch_stock on public.produksi_batch;
create trigger drop_batch_stock
  before delete on public.produksi_batch
  for each row when (old.stock_on_save) execute function public.drop_batch_stock();
drop trigger if exists confirm_batch_stock_that_left on public.stok_warna;
create trigger confirm_batch_stock_that_left
  after update on public.stok_warna
  for each row when (new.gudang < old.gudang or new.warna is distinct from old.warna)
  execute function public.confirm_batch_stock_that_left();
drop trigger if exists forget_batch_stock on public.stok_warna;
create trigger forget_batch_stock
  after delete on public.stok_warna
  for each row execute function public.confirm_batch_stock_that_left();
drop trigger if exists vendor_goods_already_in_stock on public.stok_masuk_log;
create trigger vendor_goods_already_in_stock
  before insert on public.stok_masuk_log
  for each row when (new.cmt_setoran_full_id is not null and new.qty_ditambahkan > 0)
  execute function public.vendor_goods_already_in_stock();

-- For the screens: with codes, everything about those codes; without, what still needs a check.
create or replace function public.get_batch_stock(p_kodes text[] default null)
returns table (
  kode text, batch_id uuid, size text, warna text,
  qty integer, in_stock integer, unchecked integer, counted boolean, kirim_ids uuid[]
)
language sql
stable
security invoker
set search_path = public
as $$
  select b.kode_produk, s.batch_id, s.size, s.warna, s.qty, s.in_stock, s.unchecked, s.counted_at is not null,
         array(select distinct c.cmt_jahit_kirim_id from public.jahit_cards c
               where c.batch_id = s.batch_id and c.size = s.size and c.warna = s.warna
                 and c.cmt_jahit_kirim_id is not null)
  from public.batch_stock s
  join public.produksi_batch b on b.id = s.batch_id
  where case when p_kodes is null then s.unchecked > 0 else b.kode_produk = any (p_kodes) and s.qty > 0 end
  order by b.kode_produk, s.size, s.warna
$$;

-- Saves a stock count and settles the new pieces that were counted with it, in one step.
-- p_checked: [{kode, size, warna}]. p_rows may be empty when the count matched.
create or replace function public.save_stock_count(p_rows jsonb, p_checked jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_open jsonb;
  v_result jsonb := jsonb_build_object('count', 0);
begin
  perform public.hold_stock_rows(array(
    select distinct c ->> 'kode' from jsonb_array_elements(coalesce(p_checked, '[]'::jsonb) || coalesce(p_rows, '[]'::jsonb)) c));

  select coalesce(jsonb_agg(jsonb_build_object(
           'batch_id', s.batch_id, 'kode', b.kode_produk, 'size', s.size, 'warna', s.warna, 'before', coalesce(w.gudang, 0))), '[]'::jsonb)
    into v_open
  from public.batch_stock s
  join public.produksi_batch b on b.id = s.batch_id
  join jsonb_to_recordset(coalesce(p_checked, '[]'::jsonb)) as c(kode text, size text, warna text)
    on c.kode = b.kode_produk and c.size = s.size and c.warna = s.warna
  left join public.stok_warna w on w.kode = b.kode_produk and w.size = s.size and w.warna = s.warna
  where s.unchecked > 0 and s.counted_at is null;

  if jsonb_array_length(coalesce(p_rows, '[]'::jsonb)) > 0 then
    v_result := public.save_stok_opname(p_rows);
  end if;

  update public.batch_stock s
  set unchecked = 0, counted_at = now(), updated_at = now(),
      in_stock = greatest(0, s.in_stock + least(0, coalesce(w.gudang, 0) - o.before))
  from jsonb_to_recordset(v_open) as o(batch_id uuid, kode text, size text, warna text, before integer)
  left join public.stok_warna w on w.kode = o.kode and w.size = o.size and w.warna = o.warna
  where s.batch_id = o.batch_id and s.size = o.size and s.warna = o.warna;

  return v_result || jsonb_build_object('checked', jsonb_array_length(v_open));
end;
$$;

-- Which pieces a row of "Masukkan ke Stok Gudang" stands for: those of its sewing card, of the
-- cards that went to the vendor, or, for a row typed by hand, what is still unchecked.
create or replace function public.batch_stock_links(p_card uuid, p_cmt uuid, p_kode text, p_size text, p_warna text)
returns setof public.batch_stock
language sql
stable
security invoker
set search_path = public
as $$
  select s.* from public.batch_stock s
  join public.produksi_batch b on b.id = s.batch_id
  where b.kode_produk = p_kode and s.size = p_size and s.warna = p_warna
    and case
      when p_card is not null then s.batch_id = (select c.batch_id from public.jahit_cards c where c.id = p_card)
      when p_cmt is not null then exists (
        select 1 from public.jahit_cards c
        where c.cmt_jahit_kirim_id = p_cmt and c.batch_id = s.batch_id and c.size = s.size and c.warna = s.warna)
      else s.unchecked > 0 end
$$;

-- How many pieces a code can still get before it has more than were cut.
create or replace function public.batch_stock_room(p_kode text, p_sold jsonb, p_sent jsonb)
returns integer
language sql
stable
security invoker
set search_path = public
as $$
  select greatest(0,
    coalesce((select sum(t.qty) from public.produksi_batch b cross join lateral public.batch_pieces(b.sizes) t
              where b.kode_produk = p_kode), 0)
    - coalesce((select sum(w.gudang + w.cideng + w.tegalgubug + w.ngorder) from public.stok_warna w where w.kode = p_kode), 0)
    - coalesce((select sum(greatest(0, q.value::numeric))
                from (values (p_sold -> p_kode), (p_sent -> p_kode)) as m(sizes)
                cross join lateral jsonb_each(coalesce(m.sizes, '{}'::jsonb)) z
                cross join lateral jsonb_each_text(z.value) q), 0))::integer
$$;

create or replace function public.apply_finishing_stock_intake(
  p_gajian_finishing_id uuid,
  p_rows jsonb
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row jsonb;
  v_kode text;
  v_size text;
  v_warna text;
  v_card uuid;
  v_cmt uuid;
  v_cards integer;
  v_qty integer;
  v_stock integer;
  v_sold integer;
  v_added integer;
  v_here integer;
  v_finished integer;
  v_limit integer;
  v_sold_map jsonb;
  v_sent_map jsonb;
  v_email text;
  v_name text;
  v_count integer := 0;
  v_auto record;
  v_link record;
  v_mixed boolean;
  v_settled boolean;
  v_left integer;
  v_part integer;
begin
  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_email, v_name
  from public.profiles where id = auth.uid();

  -- Two phones confirming the same code wait for each other here, so the second one sees the first one's stock.
  perform pg_advisory_xact_lock(hashtextextended('finishing-stock:' || k, 0))
  from (
    select distinct r ->> 'kode' as k
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
    order by 1) codes;
  perform public.hold_stock_rows(array(
    select distinct r ->> 'kode' from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r));

  v_sold_map := coalesce(public.get_sold_summary_by_variant(), '{}'::jsonb);
  v_sent_map := coalesce(public.get_keep_terkirim_summary_by_variant(), '{}'::jsonb);

  for v_kode in
    select distinct r ->> 'kode' from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r order by 1
  loop
    v_added := 0;
    v_settled := false;

    for v_row in
      select r from jsonb_array_elements(p_rows) with ordinality as t(r, i) where r ->> 'kode' = v_kode order by i
    loop
      v_size := v_row ->> 'size';
      v_warna := v_row ->> 'warna';
      v_card := nullif(v_row ->> 'cardId', '')::uuid;
      v_cmt := nullif(v_row ->> 'cmtKirimId', '')::uuid;
      v_cards := coalesce((v_row ->> 'qtyKartu')::integer, 0);
      continue when v_cards <= 0;
      continue when v_card is not null
        and exists (select 1 from public.stok_masuk_log l where l.jahit_card_id = v_card);
      continue when v_cmt is not null
        and exists (select 1 from public.stok_masuk_log l where l.cmt_jahit_kirim_id = v_cmt);

      -- Pieces that went into stock when their batch was saved are only compared here, never added
      -- again: what is missing leaves Gudang, and pieces that already left it stay confirmed.
      select count(*) as links, coalesce(sum(l.in_stock), 0) as in_stock, coalesce(sum(l.unchecked), 0) as unchecked,
             coalesce(bool_and(l.counted_at is not null), false) as counted
        into v_auto
      from public.batch_stock_links(v_card, v_cmt, v_kode, v_size, v_warna) l;
      if v_auto.links = 0 and exists (
        select 1 from public.jahit_cards c join public.produksi_batch b on b.id = c.batch_id
        where c.id = v_card and b.stock_on_save) then
        raise exception '%: % % sudah nggak ada di catatan produksinya. Muat ulang halaman ini, terus coba lagi.',
          v_kode, v_size, v_warna;
      end if;

      if v_auto.links > 0 then
        v_mixed := exists (
          select 1 from public.jahit_cards c join public.produksi_batch b on b.id = c.batch_id
          where c.cmt_jahit_kirim_id = v_cmt and not b.stock_on_save);
        select coalesce(sum(w.gudang + w.cideng + w.tegalgubug + w.ngorder), 0), coalesce(sum(w.gudang), 0)
          into v_stock, v_left
        from public.stok_warna w where w.kode = v_kode and w.size = v_size and w.warna = v_warna;
        v_sold := greatest(0, coalesce((v_sold_map #>> array[v_kode, v_size, v_warna])::numeric, 0))
                + greatest(0, coalesce((v_sent_map #>> array[v_kode, v_size, v_warna])::numeric, 0));
        v_qty := case
          when v_auto.counted then 0
          when v_cards < v_auto.in_stock and not v_mixed
            then -least(v_auto.in_stock - v_cards, v_auto.unchecked, v_left)
          when v_cards > v_auto.in_stock
            then least(v_cards - v_auto.in_stock, public.batch_stock_room(v_kode, v_sold_map, v_sent_map))
          else 0 end;

        v_left := v_qty;
        for v_link in
          select * from public.batch_stock_links(v_card, v_cmt, v_kode, v_size, v_warna) l
          where l.counted_at is null order by l.unchecked desc
        loop
          v_part := case when v_left < 0 then -least(-v_left, v_link.unchecked) else v_left end;
          update public.batch_stock s
          set in_stock = s.in_stock + v_part, unchecked = 0, updated_at = now()
          where s.batch_id = v_link.batch_id and s.size = v_link.size and s.warna = v_link.warna;
          v_left := v_left - v_part;
        end loop;
        if v_qty <> 0 then
          insert into public.stok_warna (kode, size, warna, gudang)
          values (v_kode, v_size, v_warna, greatest(v_qty, 0))
          on conflict (kode, size, warna) do update
            set gudang = stok_warna.gudang + v_qty, updated_at = now();
        end if;

        if v_card is not null then
          update public.jahit_cards set status = 'done', done_at = now(), updated_at = now() where id = v_card;
        elsif v_cmt is not null then
          update public.cmt_jahit_kirim set status = 'selesai', updated_at = now() where id = v_cmt;
        end if;
        insert into public.stok_masuk_log (
          kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
          jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name
        ) values (
          v_kode, v_size, v_warna, v_cards, v_stock, v_sold, v_qty,
          v_card, v_cmt, p_gajian_finishing_id, v_email, v_name
        );
        if v_qty <> 0 then
          perform public.log_history(
            p_action => 'stok-masuk-finishing',
            p_category => 'stok',
            p_kode => v_kode,
            p_nama => null,
            p_snapshot => jsonb_build_object(
              'size', v_size, 'warna', v_warna, 'lokasi', 'gudang', 'qty_ditambahkan', v_qty,
              'stok_sebelum', v_stock, 'sumber', 'gajian-finishing', 'gajian_finishing_id', p_gajian_finishing_id),
            p_before => null
          );
        end if;
        v_settled := true;
        v_count := v_count + 1;
        continue;
      end if;

      select coalesce(sum(w.gudang + w.cideng + w.tegalgubug + w.ngorder), 0) into v_stock
      from public.stok_warna w where w.kode = v_kode and w.size = v_size and w.warna = v_warna;
      v_sold := greatest(0, coalesce((v_sold_map #>> array[v_kode, v_size, v_warna])::numeric, 0))
              + greatest(0, coalesce((v_sent_map #>> array[v_kode, v_size, v_warna])::numeric, 0));
      -- For an older card, pieces a newer batch of this code brought in don't stand for its own pieces.
      select case when v_card is null and v_cmt is null then 0 else coalesce(sum(s.in_stock), 0) end into v_left
      from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id
      where b.kode_produk = v_kode and s.size = v_size and s.warna = v_warna;
      v_qty := least(coalesce((v_row ->> 'qtyDitambahkan')::integer, 0),
        greatest(0, v_cards - greatest(0, v_stock + v_sold - v_left)));

      -- Nothing to add: remember the card, so a later stock count can't bring its sold pieces back.
      if v_qty <= 0 then
        if v_card is not null or v_cmt is not null then
          insert into public.stok_masuk_log (
            kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
            jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name
          ) values (
            v_kode, v_size, v_warna, v_cards, v_stock, v_sold, 0,
            v_card, v_cmt, p_gajian_finishing_id, v_email, v_name
          );
        end if;
        continue;
      end if;

      perform public.increment_stok_gudang(
        p_kode => v_kode, p_size => v_size, p_warna => v_warna, p_delta => v_qty);

      if v_card is not null then
        update public.jahit_cards
        set status = 'done', done_at = now(), updated_at = now()
        where id = v_card;
      elsif v_cmt is not null then
        update public.cmt_jahit_kirim
        set status = 'selesai', updated_at = now()
        where id = v_cmt;
      end if;

      insert into public.stok_masuk_log (
        kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
        jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name
      ) values (
        v_kode, v_size, v_warna, v_cards, v_stock, v_sold, v_qty,
        v_card, v_cmt, p_gajian_finishing_id, v_email, v_name
      );
      perform public.log_history(
        p_action => 'stok-masuk-finishing',
        p_category => 'stok',
        p_kode => v_kode,
        p_nama => null,
        p_snapshot => jsonb_build_object(
          'size', v_size,
          'warna', v_warna,
          'lokasi', 'gudang',
          'qty_ditambahkan', v_qty,
          'stok_sebelum', v_stock,
          'sumber', 'gajian-finishing',
          'gajian_finishing_id', p_gajian_finishing_id
        ),
        p_before => null
      );
      v_added := v_added + v_qty;
      v_count := v_count + 1;
    end loop;

    continue when v_added = 0 and not v_settled;

    -- Refusing undoes everything above, for every code in this call.
    select sum(coalesce(nullif(i ->> 'jumlah', '')::numeric, 0)) into v_finished
    from public.gaji_finishing f
    cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
    where f.id = p_gajian_finishing_id and i ->> 'kode_produk' = v_kode;
    select coalesce(sum(l.qty_kartu), 0) into v_here
    from public.stok_masuk_log l where l.gajian_finishing_id = p_gajian_finishing_id and l.kode = v_kode;
    if v_finished is not null and v_here > v_finished then
      if v_settled then
        raise exception '%: barisnya % pcs, padahal yang difinishing % pcs. Hapus baris yang belum selesai, atau kurangi jumlahnya kalau ada yang rusak.',
          v_kode, v_here, v_finished;
      end if;
      raise exception '%: yang dimasukkan % pcs, padahal yang difinishing % pcs. Hapus atau kurangi baris yang lebih.',
        v_kode, v_here, v_finished;
    end if;
    continue when v_added = 0;

    -- A code never gets more pieces than were finished in all weeks, or than were cut. Pieces of a new
    -- batch that nobody confirmed yet were not finished, so they don't count as such.
    select sum(coalesce(nullif(i ->> 'jumlah', '')::numeric, 0)) into v_finished
    from public.gaji_finishing f
    cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
    where i ->> 'kode_produk' = v_kode;
    select nullif(sum(coalesce(nullif(w ->> 'qty', '')::numeric, 0)), 0) into v_limit
    from public.produksi_batch b
    cross join lateral jsonb_array_elements(coalesce(b.sizes, '[]'::jsonb)) s
    cross join lateral jsonb_array_elements(coalesce(s -> 'warna', '[]'::jsonb)) w
    where b.kode_produk = v_kode;
    select coalesce(sum(w.gudang + w.cideng + w.tegalgubug + w.ngorder), 0) into v_stock
    from public.stok_warna w where w.kode = v_kode;
    select coalesce(sum(greatest(0, q.v::numeric)), 0) into v_sold
    from (values (v_sold_map -> v_kode), (v_sent_map -> v_kode)) as m(sizes)
    cross join lateral jsonb_each(coalesce(m.sizes, '{}'::jsonb)) s
    cross join lateral jsonb_each_text(s.value) as q(k, v);
    select least(v_limit, v_finished + coalesce(sum(s.unchecked), 0)) into v_limit
    from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id where b.kode_produk = v_kode;
    if v_stock + v_sold > v_limit then
      raise exception '%: % pcs sudah ada di stok, terjual, atau dikirim. Kalau ditambah % pcs, jadinya lebih % pcs dari yang difinishing.',
        v_kode, v_stock + v_sold - v_added, v_added, v_stock + v_sold - v_limit;
    end if;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.move_batch_stock(), public.drop_batch_stock(), public.confirm_batch_stock_that_left(),
  public.vendor_goods_already_in_stock(), public.take_batch_stock_back(uuid, text) from public, anon, authenticated;
revoke all on function public.hold_stock_rows(text[]), public.get_batch_stock(text[]), public.save_stock_count(jsonb, jsonb),
  public.batch_stock_links(uuid, uuid, text, text, text), public.batch_stock_room(text, jsonb, jsonb),
  public.batch_pieces(jsonb) from public, anon;
grant execute on function public.hold_stock_rows(text[]), public.get_batch_stock(text[]), public.save_stock_count(jsonb, jsonb),
  public.batch_stock_links(uuid, uuid, text, text, text), public.batch_stock_room(text, jsonb, jsonb),
  public.batch_pieces(jsonb) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
