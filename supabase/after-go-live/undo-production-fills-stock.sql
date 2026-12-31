-- Undoes 20270101_production_fills_stock.sql. New batches go back to waiting for "Masukkan ke Stok Gudang".
-- Pieces that are in Gudang already stay there, and batch_stock keeps what it knows, so installing
-- again carries on with those batches. Works with the apps from before and after that change.

begin;
set local lock_timeout = '5s';

drop trigger if exists move_batch_stock on public.produksi_batch;
drop trigger if exists drop_batch_stock on public.produksi_batch;
drop trigger if exists confirm_batch_stock_that_left on public.stok_warna;
drop trigger if exists forget_batch_stock on public.stok_warna;
drop trigger if exists vendor_goods_already_in_stock on public.stok_masuk_log;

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

  v_sold_map := coalesce(public.get_sold_summary_by_variant(), '{}'::jsonb);
  v_sent_map := coalesce(public.get_keep_terkirim_summary_by_variant(), '{}'::jsonb);

  for v_kode in
    select distinct r ->> 'kode' from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r order by 1
  loop
    v_added := 0;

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

      select coalesce(sum(w.gudang + w.cideng + w.tegalgubug + w.ngorder), 0) into v_stock
      from public.stok_warna w where w.kode = v_kode and w.size = v_size and w.warna = v_warna;
      v_sold := greatest(0, coalesce((v_sold_map #>> array[v_kode, v_size, v_warna])::numeric, 0))
              + greatest(0, coalesce((v_sent_map #>> array[v_kode, v_size, v_warna])::numeric, 0));
      v_qty := least(coalesce((v_row ->> 'qtyDitambahkan')::integer, 0), greatest(0, v_cards - v_stock - v_sold));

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

    continue when v_added = 0;

    -- Refusing undoes everything above, for every code in this call.
    select sum(coalesce(nullif(i ->> 'jumlah', '')::numeric, 0)) into v_finished
    from public.gaji_finishing f
    cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
    where f.id = p_gajian_finishing_id and i ->> 'kode_produk' = v_kode;
    select coalesce(sum(l.qty_kartu), 0) into v_here
    from public.stok_masuk_log l where l.gajian_finishing_id = p_gajian_finishing_id and l.kode = v_kode;
    if v_finished is not null and v_here > v_finished then
      raise exception '%: yang dimasukkan % pcs, padahal yang difinishing % pcs. Hapus atau kurangi baris yang lebih.',
        v_kode, v_here, v_finished;
    end if;

    -- A code never gets more pieces than were finished in all weeks, or than were cut.
    select sum(coalesce(nullif(i ->> 'jumlah', '')::numeric, 0)) into v_finished
    from public.gaji_finishing f
    cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) i
    where i ->> 'kode_produk' = v_kode;
    select least(v_finished, nullif(sum(coalesce(nullif(w ->> 'qty', '')::numeric, 0)), 0)) into v_limit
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
    if v_stock + v_sold > v_limit then
      raise exception '%: % pcs sudah ada di stok, terjual, atau dikirim. Kalau ditambah % pcs, jadinya lebih % pcs dari yang difinishing.',
        v_kode, v_stock + v_sold - v_added, v_added, v_stock + v_sold - v_limit;
    end if;
  end loop;

  return v_count;
end;
$$;

drop function if exists public.move_batch_stock();
drop function if exists public.drop_batch_stock();
drop function if exists public.take_batch_stock_back(uuid, text);
drop function if exists public.confirm_batch_stock_that_left();
drop function if exists public.vendor_goods_already_in_stock();
drop function if exists public.get_batch_stock(text[]);
drop function if exists public.save_stock_count(jsonb, jsonb);
drop function if exists public.batch_stock_links(uuid, uuid, text, text, text);
drop function if exists public.batch_stock_room(text, jsonb, jsonb);
drop function if exists public.batch_pieces(jsonb);
drop function if exists public.hold_stock_rows(text[]);
alter table if exists public.produksi_batch alter column stock_on_save set default false;

notify pgrst, 'reload schema';

commit;
