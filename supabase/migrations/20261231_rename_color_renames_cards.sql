-- Renaming a color of a product also renames it on the sewing cards of that code. Before, the cards
-- kept the old name and no longer matched their batch, so the next save of the batch made new cards.
-- Saving a batch also accepts several renamed colors of the same amount on finished cards.
-- rename_produk_warna was made on the server and its full text is not in this repo.
-- Run after 20261231_batch_edit_keeps_cards_right.sql.
-- Undo: supabase/after-go-live/undo-rename-color-renames-cards.sql

begin;
set local lock_timeout = '5s';

-- Stops when a function changed below is not the one this file was written for.
do $$
begin
  if not exists (
    select 1 from pg_proc
    where oid = to_regprocedure('public.rename_produk_warna(text, text, text)')
      and md5(regexp_replace(regexp_replace(prosrc, '--[^\n]*', '', 'g'), '\s', '', 'g')) in ('1a8d33ce09f430853cb72c034086fe9f', 'ea31634b5c28eddb810b23830f845034')) then
    raise exception 'BERHENTI, belum ada yang diubah: fungsi rename_produk_warna di server beda dari yang aku kenal.';
  end if;
  if not exists (
    select 1 from pg_proc
    where oid = to_regprocedure('public.sync_batch_jahit_cards(uuid, text, jsonb)')
      and md5(regexp_replace(regexp_replace(prosrc, '--[^\n]*', '', 'g'), '\s', '', 'g')) in ('5c0a5891f722af04bb19fd221db59325', '4d5ca4b4352a271174b2f940e186c5f7')) then
    raise exception 'BERHENTI, belum ada yang diubah: fungsi sync_batch_jahit_cards di server beda dari yang aku kenal.';
  end if;
end $$;

-- Adds one step before the end and keeps everything else of the function as the server has it.
do $do$
declare
  v_src text;
  v_def text;
  v_step constant text := $step$
  -- 6. jahit_cards: the sewing cards of this code's batches take the new color name too.
  update jahit_cards c
  set warna = p_new_warna, updated_at = now()
  from produksi_batch b
  where b.id = c.batch_id and b.kode_produk = p_kode and c.warna = p_old_warna
    and not exists (
      select 1 from jahit_cards o
      where o.batch_id = c.batch_id and o.size = c.size and o.warna = p_new_warna);
$step$;
begin
  select prosrc, pg_get_functiondef(oid) into v_src, v_def
  from pg_proc where oid = to_regprocedure('public.rename_produk_warna(text, text, text)');
  if v_src not like '%update jahit_cards%' then
    execute replace(v_def, v_src, regexp_replace(v_src, 'end;\s*$', '') || v_step || 'end;' || chr(10));
  end if;
end $do$;

create or replace function public.sync_batch_jahit_cards(p_batch_id uuid, p_kode text, p_sizes jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_wants jsonb;
  v_want record;
  v_card public.jahit_cards%rowtype;
  v_found boolean;
  v_used uuid[] := '{}';
  v_handled text[] := '{}';
  v_new uuid[] := '{}';
  v_kirim uuid[] := '{}';
  v_inserted jsonb := '[]'::jsonb;
  v_moved integer := 0;
  v_removed integer := 0;
begin
  if p_batch_id is null or jsonb_array_length(coalesce(p_sizes, '[]'::jsonb)) = 0 then
    return jsonb_build_object('inserted', v_inserted, 'resyncKirimIds', '[]'::jsonb, 'moved', 0, 'removed', 0);
  end if;

  perform 1 from public.produksi_batch where id = p_batch_id for update;
  perform 1 from public.jahit_cards where batch_id = p_batch_id for update;

  select coalesce(jsonb_agg(t), '[]'::jsonb) into v_wants
  from (
    select s ->> 'size' as size, w ->> 'warna' as warna,
           sum(coalesce(nullif(w ->> 'qty', '')::integer, 0)) as qty
    from jsonb_array_elements(p_sizes) s
    cross join lateral jsonb_array_elements(coalesce(s -> 'warna', '[]'::jsonb)) w
    group by 1, 2
    having sum(coalesce(nullif(w ->> 'qty', '')::integer, 0)) > 0) t;

  -- Cards that still fit: only the amount can change, and only before the work is handed in.
  for v_card in
    update public.jahit_cards c set qty = t.qty, updated_at = now()
    from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer)
    where c.batch_id = p_batch_id and c.size = t.size and c.warna = t.warna
      and c.status = 'belum_assign' and c.qty <> t.qty
    returning c.*
  loop
    if v_card.cmt_jahit_kirim_id is not null then
      v_kirim := v_kirim || v_card.cmt_jahit_kirim_id;
    end if;
  end loop;

  for v_want in
    select t.* from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer)
    where not exists (
      select 1 from public.jahit_cards c
      where c.batch_id = p_batch_id and c.size = t.size and c.warna = t.warna)
    order by t.size, t.warna
  loop
    -- The card this one replaces: same color in another size, or same size in another color when
    -- as many colors with this amount came as went. Several at once only count for finished,
    -- paid, or vendor cards: those stay as they are, so it doesn't matter which one is which.
    select c.* into v_card
    from public.jahit_cards c
    where c.batch_id = p_batch_id
      and not c.id = any (v_used)
      and not exists (
        select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer)
        where t.size = c.size and t.warna = c.warna)
      and (
        c.warna = v_want.warna
        or (c.size = v_want.size and c.qty = v_want.qty
            and not exists (
              select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer)
              where t.warna = c.warna)
            and (
              select case when count(*) = 1 or bool_and(o.status = 'done' or o.gajian_jahit_id is not null
                       or o.cmt_jahit_kirim_id is not null) then count(*) end
              from public.jahit_cards o
              where o.batch_id = p_batch_id and o.size = c.size and o.qty = c.qty
                and not o.id = any (v_used)
                and not exists (
                  select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer)
                  where t.size = o.size and t.warna = o.warna))
            = (
              select count(*) from jsonb_to_recordset(v_wants) as n(size text, warna text, qty integer)
              where n.size = c.size and n.qty = c.qty
                and not n.size || '/' || n.warna = any (v_handled)
                and not exists (
                  select 1 from public.jahit_cards o
                  where o.batch_id = p_batch_id and o.size = n.size and o.warna = n.warna
                    and not o.id = any (v_new)))))
    order by (c.warna = v_want.warna) desc, (c.qty = v_want.qty) desc, c.created_at, c.id
    limit 1;
    v_found := found;

    if not v_found then
      insert into public.jahit_cards (batch_id, kode_produk, size, warna, qty)
      values (p_batch_id, p_kode, v_want.size, v_want.warna, v_want.qty)
      returning * into v_card;
      v_inserted := v_inserted || to_jsonb(v_card);
      v_used := v_used || v_card.id;
      v_new := v_new || v_card.id;
      continue;
    end if;

    v_used := v_used || v_card.id;
    v_handled := v_handled || (v_want.size || '/' || v_want.warna);
    -- A finished, paid or vendor card stays as it is. It stands for these pieces, so no second card.
    if v_card.status <> 'done' and v_card.gajian_jahit_id is null and v_card.cmt_jahit_kirim_id is null then
      update public.jahit_cards
      set size = v_want.size, warna = v_want.warna,
          qty = case when status = 'belum_assign' then v_want.qty else qty end,
          updated_at = now()
      where id = v_card.id;
      v_moved := v_moved + 1;
    end if;
  end loop;

  -- What is left has no place in the batch. Only cards nobody holds are removed.
  delete from public.jahit_cards c
  where c.batch_id = p_batch_id
    and not c.id = any (v_used)
    and c.status = 'belum_assign'
    and c.karyawan_id is null
    and c.gajian_jahit_id is null
    and c.cmt_jahit_kirim_id is null
    and not exists (
      select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer) where t.size = c.size and t.warna = c.warna);
  get diagnostics v_removed = row_count;

  return jsonb_build_object(
    'inserted', v_inserted,
    'resyncKirimIds', to_jsonb(array(select distinct unnest(v_kirim))),
    'moved', v_moved,
    'removed', v_removed);
end;
$$;

commit;
