-- Undo of 20261231_old_batches_get_no_cards.sql. Data stays as it is.

begin;
set local lock_timeout = '5s';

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
