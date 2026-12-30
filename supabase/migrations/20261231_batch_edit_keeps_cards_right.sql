-- Editing the sizes or colors of a production batch no longer leaves the old sewing cards and
-- the old cutting targets behind. Unpaid cards move to the new size or color, cards nobody holds
-- are removed when their pieces are gone, and finished, paid or vendor cards are never touched.
-- Run before deploying the admin-produksi function that calls sync_batch_jahit_cards.
-- Undo: supabase/after-go-live/undo-batch-edit-keeps-cards-right.sql, after the older function is back.

begin;
set local lock_timeout = '5s';

-- Stops when the function replaced below is not the one this file was written for.
do $$
declare
  v_hash text;
begin
  select md5(btrim(regexp_replace(p.prosrc, '\s+', ' ', 'g'))) into v_hash
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname = 'update_produksi_batch'
    and p.oid = to_regprocedure('public.update_produksi_batch(uuid, text, text, date, integer, jsonb, jsonb, text, text, integer, uuid, text, jsonb, text[])');
  if v_hash is null or v_hash not in ('acec677037b64a4c73bcf8ff326aede6', 'ccff603fe8187b1e83f5435b117dd079') then
    raise exception 'BERHENTI, belum ada yang diubah: fungsi update_produksi_batch di server beda dari yang aku kenal.';
  end if;
end $$;

create or replace function public.update_produksi_batch(
  p_batch_id uuid,
  p_initial_kode text,
  p_kode text,
  p_tanggal date,
  p_total_kain integer,
  p_sizes jsonb,
  p_bahan_dipakai jsonb,
  p_batch_no text,
  p_catatan text,
  p_upah_jahit integer,
  p_tukang_potong_id uuid,
  p_tukang_potong_nama text,
  p_fallback_variants jsonb,
  p_fallback_warna text[]
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_kode_changed boolean;
  v_clash text;
  v_renamed_count integer;
  v_existing text;
  v_before public.produksi_batch%rowtype;
  v_sz jsonb;
  v_w jsonb;
  v_gone record;
begin
  if p_kode is null or btrim(p_kode) = '' then
    raise exception 'Kode produk wajib diisi';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  select * into v_before from public.produksi_batch where id = p_batch_id;
  if not found then
    raise exception 'Batch produksi tidak ditemukan.';
  end if;

  v_kode_changed := p_kode <> p_initial_kode;

  if v_kode_changed then
    select kode into v_clash from public.products where kode = p_kode;
    if v_clash is not null then
      raise exception 'Kode produk "%" sudah dipakai produk lain — pilih kode lain.', p_kode;
    end if;

    update public.products set kode = p_kode where kode = p_initial_kode;
    get diagnostics v_renamed_count = row_count;

    if v_renamed_count = 0 then
      insert into public.products (kode, variants, warna)
      values (p_kode, p_fallback_variants, coalesce(p_fallback_warna, array[]::text[]))
      on conflict (kode) do nothing;
    end if;
  else
    select kode into v_existing from public.products where kode = p_kode;
    if v_existing is null then
      insert into public.products (kode, variants, warna)
      values (p_kode, p_fallback_variants, coalesce(p_fallback_warna, array[]::text[]))
      on conflict (kode) do nothing;
    end if;
  end if;

  update public.produksi_batch set
    batch_no = p_batch_no,
    kode_produk = p_kode,
    tanggal_produksi = p_tanggal,
    total_kain = p_total_kain,
    sizes = coalesce(p_sizes, '[]'::jsonb),
    bahan_dipakai = coalesce(p_bahan_dipakai, '[]'::jsonb),
    catatan = p_catatan,
    upah_jahit = coalesce(p_upah_jahit, 0),
    tukang_potong_id = p_tukang_potong_id,
    tukang_potong_nama = p_tukang_potong_nama
  where id = p_batch_id;

  if v_kode_changed then
    delete from public.expected_stok where kode = p_initial_kode;
  else
    -- A size or color taken out of the batch leaves the cutting target, unless another batch has it.
    for v_gone in
      select distinct s ->> 'size' as size, w ->> 'warna' as warna
      from jsonb_array_elements(coalesce(v_before.sizes, '[]'::jsonb)) s
      cross join lateral jsonb_array_elements(coalesce(s -> 'warna', '[]'::jsonb)) w
      except
      select s ->> 'size', w ->> 'warna'
      from public.produksi_batch b
      cross join lateral jsonb_array_elements(coalesce(b.sizes, '[]'::jsonb)) s
      cross join lateral jsonb_array_elements(coalesce(s -> 'warna', '[]'::jsonb)) w
      where b.kode_produk = p_kode
    loop
      delete from public.expected_stok
      where kode = p_kode and size = v_gone.size and warna = v_gone.warna and baseline_at is null;
      update public.expected_stok set expected_qty = 0, updated_at = now()
      where kode = p_kode and size = v_gone.size and warna = v_gone.warna;
    end loop;
  end if;

  for v_sz in select * from jsonb_array_elements(coalesce(p_sizes, '[]'::jsonb))
  loop
    for v_w in select * from jsonb_array_elements(coalesce(v_sz -> 'warna', '[]'::jsonb))
    loop
      insert into public.expected_stok (kode, size, warna, expected_qty)
      values (p_kode, v_sz ->> 'size', v_w ->> 'warna', coalesce((v_w ->> 'qty')::integer, 0))
      on conflict (kode, size, warna) do update set
        expected_qty = excluded.expected_qty,
        updated_at = now();
    end loop;
  end loop;

  insert into public.product_history
    (action, category, kode, nama, snapshot, before_snapshot, user_email, user_name)
  values
    ('batch-produksi', 'produksi', p_kode, p_kode,
     jsonb_build_object(
       'batch_no', p_batch_no, 'tanggal', p_tanggal, 'total_kain', p_total_kain,
       'sizes', p_sizes, 'catatan', p_catatan, 'edit', true
     ),
     jsonb_build_object(
       'batch_no', v_before.batch_no, 'kode_produk', v_before.kode_produk,
       'tanggal', v_before.tanggal_produksi
     ),
     v_user_email, v_user_name);

  return jsonb_build_object('id', p_batch_id, 'kode', p_kode);
end;
$$;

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
    -- The card this one replaces: same color in another size, or same size in another color
    -- when only one color with this amount came and went.
    select c.* into v_card
    from public.jahit_cards c
    where c.batch_id = p_batch_id
      and not c.id = any (v_used)
      and not exists (
        select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer) where t.size = c.size and t.warna = c.warna)
      and (
        c.warna = v_want.warna
        or (c.size = v_want.size and c.qty = v_want.qty
            and not exists (select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer) where t.warna = c.warna)
            and 1 = (
              select count(*) from public.jahit_cards o
              where o.batch_id = p_batch_id and o.size = c.size and o.qty = c.qty
                and not o.id = any (v_used)
                and not exists (
                  select 1 from jsonb_to_recordset(v_wants) as t(size text, warna text, qty integer) where t.size = o.size and t.warna = o.warna))
            and 1 = (
              select count(*) from jsonb_to_recordset(v_wants) as n(size text, warna text, qty integer)
              where n.size = c.size and n.qty = c.qty
                and not exists (
                  select 1 from public.jahit_cards o
                  where o.batch_id = p_batch_id and o.size = n.size and o.warna = n.warna))))
    order by (c.warna = v_want.warna) desc, (c.qty = v_want.qty) desc, c.created_at, c.id
    limit 1;
    v_found := found;

    if not v_found then
      insert into public.jahit_cards (batch_id, kode_produk, size, warna, qty)
      values (p_batch_id, p_kode, v_want.size, v_want.warna, v_want.qty)
      returning * into v_card;
      v_inserted := v_inserted || to_jsonb(v_card);
      v_used := v_used || v_card.id;
      continue;
    end if;

    v_used := v_used || v_card.id;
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
