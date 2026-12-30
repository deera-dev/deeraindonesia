-- Locking a payroll week marks sewing cards done only for work that was typed by hand.
-- Scanned cards are already marked by save_gaji_jahit. Counting them again took the unpaid card
-- of another sewer with the same code, put the paid sewer's name on it and hid it from payroll.
-- Works in any order with 20261231_lock_final_gajian.sql and 20261231_unlock_final_gajian.sql.
-- Undo: supabase/after-go-live/undo-lock-keeps-other-sewers-cards.sql

begin;
set local lock_timeout = '5s';

-- Stops when the function replaced below is not the one this file was written for.
do $$
declare
  v_hash text;
begin
  select md5(btrim(regexp_replace(p.prosrc, '\s+', ' ', 'g'))) into v_hash
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname = 'sync_jahit_cards_from_gajian';
  if v_hash is null or v_hash not in ('9a214b0f2579201c8c4fe8993fac8c3f', 'c626873f50e3fc0f84e4b758eecfee76') then
    raise exception 'BERHENTI, belum ada yang diubah: fungsi sync_jahit_cards_from_gajian di server beda dari yang aku kenal.';
  end if;
end $$;

create or replace function public.sync_jahit_cards_from_gajian(p_gajian_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_work record;
  v_card record;
  v_remaining integer;
  v_updated integer := 0;
  v_synced text[] := '{}';
begin
  for v_work in
    select it ->> 'kode' as kode, j.karyawan_id, k.nama,
           sum((it ->> 'jumlah')::numeric)::integer as qty
    from public.gaji_jahit j
    join public.karyawan k on k.id = j.karyawan_id
    cross join lateral jsonb_array_elements(coalesce(j.kartu_items, '[]'::jsonb)) it
    where j.gajian_id = p_gajian_id
      and coalesce(it ->> 'jahit_card_id', '') = ''
      and coalesce((it ->> 'jumlah')::numeric, 0) > 0
      and exists (
        select 1
        from public.gaji_finishing f
        cross join lateral jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) fi
        where f.gajian_id = p_gajian_id
          and fi ->> 'kode_produk' = it ->> 'kode'
          and coalesce((fi ->> 'jumlah')::numeric, 0) > 0)
    group by it ->> 'kode', j.karyawan_id, k.nama
    order by min(j.created_at), it ->> 'kode'
  loop
    v_remaining := v_work.qty;

    -- Only this sewer's own cards, then cards nobody holds. Never one with a CMT vendor.
    for v_card in
      select id, qty from public.jahit_cards
      where kode_produk = v_work.kode
        and status <> 'done'
        and gajian_jahit_id is null
        and cmt_jahit_kirim_id is null
        and (karyawan_id = v_work.karyawan_id or karyawan_id is null)
        and qty > 0
      order by (karyawan_id is null), (status = 'ready_finishing') desc, created_at, id
      for update
    loop
      exit when v_remaining <= 0;
      continue when v_card.qty > v_remaining;

      update public.jahit_cards
      set status = 'done',
          karyawan_id = v_work.karyawan_id,
          karyawan_nama = coalesce(karyawan_nama, v_work.nama),
          assigned_at = coalesce(assigned_at, now()),
          moved_to_progress_at = coalesce(moved_to_progress_at, now()),
          moved_to_finishing_at = coalesce(moved_to_finishing_at, now()),
          done_at = now(),
          updated_at = now()
      where id = v_card.id;

      v_updated := v_updated + 1;
      v_remaining := v_remaining - v_card.qty;
      if not v_work.kode = any (v_synced) then
        v_synced := v_synced || v_work.kode;
      end if;
    end loop;
  end loop;

  return jsonb_build_object('updated_cards', v_updated, 'kode_synced', to_jsonb(v_synced));
end;
$$;

commit;
