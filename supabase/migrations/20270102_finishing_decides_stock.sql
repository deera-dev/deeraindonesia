-- "Masukkan ke Stok Gudang" goes by two numbers per code: what was cut and what was finished, over
-- all weeks. Finished pieces are the ones that exist; cut but not finished means rejected, unless
-- someone says the rest is not finished yet. What is left = finished - sold - sent, in all places.
-- Only adds things, so the app from before this change keeps working.
-- Works with and without 20270101_production_fills_stock.sql, in any order.
-- Undo: supabase/after-go-live/undo-finishing-decides-stock.sql

begin;
set local lock_timeout = '5s';

create table if not exists public.finishing_reject (
  kode text not null references public.products(kode) on update cascade on delete cascade,
  size text not null,
  warna text not null,
  qty integer not null check (qty > 0),
  updated_at timestamptz not null default now(),
  primary key (kode, size, warna)
);
alter table public.finishing_reject enable row level security;
drop policy if exists finishing_reject_all on public.finishing_reject;
create policy finishing_reject_all on public.finishing_reject for all to authenticated using (true) with check (true);
revoke all on public.finishing_reject from anon;
grant select, insert, update, delete on public.finishing_reject to authenticated;

-- Everything the screen needs, per code. Saving sends `stamp` back, so nobody saves old numbers.
--   finished: all weeks, every finishing person, and goods a vendor handed in finished
--   here: what the given finishing entry holds itself
--   counted: 'after' when the code was counted after that entry, 'before' after an earlier finishing
--   rows: cut, out (sold or sent), gudang, other (all other places), reject (recorded before),
--         recorded (cut pieces that went into stock when their batch was saved)
create or replace function public.get_finishing_stock(p_kodes text[], p_gajian_finishing_id uuid default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_kode text;
  v_sold jsonb := coalesce(public.get_sold_summary_by_variant(), '{}'::jsonb);
  v_sent jsonb := coalesce(public.get_keep_terkirim_summary_by_variant(), '{}'::jsonb);
  v_ledger jsonb;
  v_entry timestamptz;
  v_first timestamptz;
  v_count timestamptz;
  v_finished numeric;
  v_here numeric;
  v_code jsonb;
  v_result jsonb := '{}'::jsonb;
begin
  select f.created_at into v_entry from public.gaji_finishing f where f.id = p_gajian_finishing_id;

  for v_kode in select distinct k from unnest(p_kodes) k where k is not null order by 1
  loop
    v_ledger := '[]'::jsonb;
    if to_regclass('public.batch_stock') is not null then
      select coalesce(jsonb_agg(jsonb_build_object('size', s.size, 'warna', s.warna, 'qty', s.qty)), '[]'::jsonb) into v_ledger
      from public.batch_stock s join public.produksi_batch b on b.id = s.batch_id where b.kode_produk = v_kode;
    end if;

    select coalesce(sum(x.qty), 0), coalesce(sum(x.qty) filter (where x.id = p_gajian_finishing_id), 0), min(x.created_at)
      into v_finished, v_here, v_first
    from (
      select f.id, f.created_at, coalesce(nullif(i ->> 'jumlah', '')::numeric, 0) as qty
      from public.gaji_finishing f cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
      where i ->> 'kode_produk' = v_kode
      union all
      select v.id, v.created_at, coalesce(nullif(i ->> 'qty', '')::numeric, 0)
      from public.cmt_setoran_full v cross join lateral jsonb_array_elements(coalesce(v.items, '[]'::jsonb)) i
      where v.kode_produk = v_kode
    ) x;

    select max(t.at) into v_count
    from (
      select h.changed_at as at from public.product_history h where h.kode = v_kode and h.action = 'stok-opname'
      union all
      select c.checked_at from public.stok_opname_counted c where c.kode = v_kode
    ) t;

    with numbers as (
      select z ->> 'size' as size, coalesce(nullif(w ->> 'warna', ''), '_') as warna,
             greatest(0, coalesce(nullif(w ->> 'qty', '')::numeric, 0)) as cut,
             0 as sold, 0 as gudang, 0 as other, 0 as reject, 0 as recorded
      from public.produksi_batch b
      cross join lateral jsonb_array_elements(coalesce(b.sizes, '[]'::jsonb)) z
      cross join lateral jsonb_array_elements(coalesce(z -> 'warna', '[]'::jsonb)) w
      where b.kode_produk = v_kode
      union all
      select z.key, q.key, 0, q.value::numeric, 0, 0, 0, 0
      from (values (v_sold -> v_kode), (v_sent -> v_kode)) as m(sizes)
      cross join lateral jsonb_each(coalesce(m.sizes, '{}'::jsonb)) z
      cross join lateral jsonb_each_text(z.value) q
      union all
      select w.size, w.warna, 0, 0, w.gudang, w.cideng + w.tegalgubug + w.ngorder, 0, 0
      from public.stok_warna w where w.kode = v_kode
      union all
      select r.size, r.warna, 0, 0, 0, 0, r.qty, 0 from public.finishing_reject r where r.kode = v_kode
      union all
      select l ->> 'size', l ->> 'warna', 0, 0, 0, 0, 0, (l ->> 'qty')::numeric from jsonb_array_elements(v_ledger) l
    ),
    variants as (
      select size, warna, sum(cut)::integer as cut, greatest(0, sum(sold))::integer as sold,
             sum(gudang)::integer as gudang, sum(other)::integer as other, sum(reject)::integer as reject,
             sum(recorded)::integer as recorded
      from numbers group by size, warna
      having sum(cut) > 0 or sum(sold) > 0 or sum(gudang) > 0 or sum(other) > 0
    )
    select jsonb_build_object(
        'finished', v_finished::integer,
        'here', v_here::integer,
        'counted', case when v_count > v_entry then 'after' when v_count > v_first then 'before' end,
        'rows', coalesce(jsonb_agg(jsonb_build_object('size', size, 'warna', warna, 'cut', cut, 'out', sold,
          'gudang', gudang, 'other', other, 'reject', reject, 'recorded', recorded) order by size, warna), '[]'::jsonb))
      into v_code
    from variants;
    v_result := v_result || jsonb_build_object(v_kode, v_code || jsonb_build_object('stamp', md5(v_code::text)));
  end loop;
  return v_result;
end;
$$;

-- Saves what the screen showed. p_codes:
--   [{kode, stamp, reject: [{size, warna, qty}], later: [...], gudang: [{size, warna, qty}]}]
-- `later` is cut but not finished yet. `gudang` is the new number for the rows that change. The screen
-- works it out; here it must add up: finished - out is left, in all places together.
create or replace function public.settle_finishing_stock(p_gajian_finishing_id uuid, p_codes jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_kodes text[];
  v_all jsonb;
  v_in jsonb;
  v_now jsonb;
  v_kode text;
  v_cut integer;
  v_out integer;
  v_stock integer;
  v_short integer;
  v_change integer;
  v_up boolean;
  v_moved jsonb;
  v_email text;
  v_name text;
  v_added integer := 0;
  v_taken integer := 0;
begin
  select email, coalesce(full_name, split_part(email, '@', 1)) into v_email, v_name
  from public.profiles where id = auth.uid();

  v_kodes := array(select distinct c ->> 'kode' from jsonb_array_elements(coalesce(p_codes, '[]'::jsonb)) c order by 1);
  perform pg_advisory_xact_lock(hashtextextended('finishing-stock:' || k, 0)) from unnest(v_kodes) k;
  if to_regprocedure('public.hold_stock_rows(text[])') is not null then
    perform public.hold_stock_rows(v_kodes);
  else
    perform 1 from public.stok_warna w where w.kode = any (v_kodes) order by w.id for update;
  end if;
  v_all := public.get_finishing_stock(v_kodes, p_gajian_finishing_id);

  for v_in in select c from jsonb_array_elements(coalesce(p_codes, '[]'::jsonb)) c order by c ->> 'kode'
  loop
    v_kode := v_in ->> 'kode';
    v_now := v_all -> v_kode;
    if v_now ->> 'stamp' is distinct from v_in ->> 'stamp' then
      raise exception '%: angkanya baru saja berubah. Tutup layar ini, buka lagi, terus cek sebelum disimpan.', v_kode;
    end if;

    select sum((r ->> 'cut')::integer), sum((r ->> 'out')::integer), sum((r ->> 'gudang')::integer + (r ->> 'other')::integer)
      into v_cut, v_out, v_stock
    from jsonb_array_elements(v_now -> 'rows') r;
    if coalesce(v_cut, 0) = 0 then
      raise exception '%: tidak ada di catatan produksi, jadi stoknya belum bisa dihitung.', v_kode;
    end if;
    select coalesce(sum((s ->> 'qty')::integer), 0) into v_short
    from jsonb_array_elements(coalesce(v_in -> 'reject', '[]'::jsonb) || coalesce(v_in -> 'later', '[]'::jsonb)) s;
    if v_short <> v_cut - (v_now ->> 'finished')::integer or exists (
      select 1
      from (
        select s ->> 'size' as size, s ->> 'warna' as warna, sum((s ->> 'qty')::integer) as qty, min((s ->> 'qty')::integer) as least
        from jsonb_array_elements(coalesce(v_in -> 'reject', '[]'::jsonb) || coalesce(v_in -> 'later', '[]'::jsonb)) s
        group by 1, 2) x
      left join jsonb_to_recordset(v_now -> 'rows') as r(size text, warna text, cut integer) using (size, warna)
      where x.least <= 0 or x.qty > coalesce(r.cut, 0)) then
      raise exception '%: jumlah yang kurang belum pas dengan selisih produksi dan finishing.', v_kode;
    end if;

    select coalesce(sum(n.qty - coalesce(r.gudang, 0)), 0), coalesce(bool_or(n.qty > coalesce(r.gudang, 0)), false),
           coalesce(jsonb_agg(jsonb_build_object('size', n.size, 'warna', n.warna, 'qty', n.qty - coalesce(r.gudang, 0))
             order by n.size, n.warna) filter (where n.qty <> coalesce(r.gudang, 0)), '[]'::jsonb)
      into v_change, v_up, v_moved
    from jsonb_to_recordset(coalesce(v_in -> 'gudang', '[]'::jsonb)) as n(size text, warna text, qty integer)
    left join jsonb_to_recordset(v_now -> 'rows') as r(size text, warna text, gudang integer) using (size, warna);
    -- Too many pieces recorded at a market can't be taken off from here, so more may stay, but never grow.
    if v_moved <> '[]'::jsonb and v_stock + v_change <> greatest(0, (v_now ->> 'finished')::integer - v_out)
      and (v_up or v_stock + v_change < (v_now ->> 'finished')::integer - v_out) then
      raise exception '%: stoknya jadi % pcs, padahal finishing % pcs dikurangi yang keluar % pcs.',
        v_kode, v_stock + v_change, v_now ->> 'finished', v_out;
    end if;

    insert into public.stok_warna as w (kode, size, warna, gudang)
    select v_kode, n.size, n.warna, n.qty
    from jsonb_to_recordset(coalesce(v_in -> 'gudang', '[]'::jsonb)) as n(size text, warna text, qty integer)
    on conflict (kode, size, warna) do update set gudang = excluded.gudang, updated_at = now()
    where w.gudang <> excluded.gudang;

    delete from public.finishing_reject r where r.kode = v_kode;
    insert into public.finishing_reject (kode, size, warna, qty)
    select v_kode, s.size, s.warna, sum(s.qty)
    from jsonb_to_recordset(coalesce(v_in -> 'reject', '[]'::jsonb)) as s(size text, warna text, qty integer)
    group by s.size, s.warna;

    -- Colors with nothing left to finish are done: their cards are not offered again. The status of a
    -- card stays as it is, because the sewer may still have to be paid for it.
    with done as (
      select r.size, r.warna, r.gudang, r.other, r.out,
             coalesce((select (m ->> 'qty')::integer from jsonb_array_elements(v_moved) m
                       where m ->> 'size' = r.size and m ->> 'warna' = r.warna), 0) as change
      from jsonb_to_recordset(v_now -> 'rows') as r(size text, warna text, cut integer, "out" integer, gudang integer, other integer)
      where r.cut > 0 and not exists (
        select 1 from jsonb_array_elements(coalesce(v_in -> 'later', '[]'::jsonb)) l
        where l ->> 'size' = r.size and l ->> 'warna' = r.warna)
    ),
    cards as (
      select d.*, c.id as card, c.qty, null::uuid as kirim
      from done d join public.jahit_cards c on c.kode_produk = v_kode and c.size = d.size and c.warna = d.warna
      where c.cmt_jahit_kirim_id is null and not exists (select 1 from public.stok_masuk_log l where l.jahit_card_id = c.id)
      union all
      select d.*, null, coalesce(k.qty_setor, k.qty), k.id
      from done d join public.cmt_jahit_kirim k on k.kode_produk = v_kode and k.size = d.size and k.warna = d.warna
      where k.status = 'setor' and not exists (select 1 from public.stok_masuk_log l where l.cmt_jahit_kirim_id = k.id)
    )
    insert into public.stok_masuk_log (kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
      jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name)
    select v_kode, size, warna, qty, gudang + other, "out",
           case when row_number() over (partition by size, warna order by card, kirim) = 1 then change else 0 end,
           card, kirim, p_gajian_finishing_id, v_email, v_name
    from cards;
    update public.cmt_jahit_kirim k set status = 'selesai', updated_at = now()
    where k.kode_produk = v_kode and k.status = 'setor'
      and exists (select 1 from public.stok_masuk_log l where l.cmt_jahit_kirim_id = k.id);

    if to_regclass('public.batch_stock') is not null then
      update public.batch_stock s
      set unchecked = 0, updated_at = now(),
          in_stock = greatest(0, s.qty - coalesce((select r.qty from public.finishing_reject r
            where r.kode = v_kode and r.size = s.size and r.warna = s.warna), 0))
      from public.produksi_batch b
      where b.id = s.batch_id and b.kode_produk = v_kode
        and not exists (
          select 1 from jsonb_array_elements(coalesce(v_in -> 'later', '[]'::jsonb)) l
          where l ->> 'size' = s.size and l ->> 'warna' = s.warna);
    end if;

    if v_moved <> '[]'::jsonb then
      perform public.log_history(
        p_action => 'stok-masuk-finishing', p_category => 'stok', p_kode => v_kode, p_nama => null,
        p_snapshot => jsonb_build_object('lokasi', 'gudang', 'moved', v_moved, 'finishing', v_now -> 'finished',
          'keluar', v_out, 'reject', coalesce(v_in -> 'reject', '[]'::jsonb),
          'sumber', 'gajian-finishing', 'gajian_finishing_id', p_gajian_finishing_id),
        p_before => null);
    end if;
    select v_added + coalesce(sum(greatest(0, (m ->> 'qty')::integer)), 0),
           v_taken + coalesce(sum(greatest(0, -(m ->> 'qty')::integer)), 0)
      into v_added, v_taken
    from jsonb_array_elements(v_moved) m;
  end loop;
  return jsonb_build_object('ditambahkan', v_added, 'dikurangi', v_taken);
end;
$$;

revoke all on function public.get_finishing_stock(text[], uuid), public.settle_finishing_stock(uuid, jsonb) from public, anon;
grant execute on function public.get_finishing_stock(text[], uuid), public.settle_finishing_stock(uuid, jsonb) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
