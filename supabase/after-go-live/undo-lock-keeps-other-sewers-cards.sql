-- Undo of 20261231_lock_keeps_other_sewers_cards.sql: puts back the function from
-- 20261219_gajian_atomic_rpc.sql. Data stays as it is.

begin;
set local lock_timeout = '5s';

create or replace function public.sync_jahit_cards_from_gajian(p_gajian_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_kode text;
  v_contrib record;
  v_card record;
  v_queue jsonb;
  v_idx integer;
  v_remaining integer;
  v_cur jsonb;
  v_updated integer := 0;
  v_synced text[] := '{}';
  v_any boolean;
begin
  for v_kode in
    select distinct it ->> 'kode_produk'
    from public.gaji_finishing f, jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) it
    where f.gajian_id = p_gajian_id
      and coalesce((it ->> 'jumlah')::numeric, 0) > 0
      and coalesce(it ->> 'kode_produk', '') <> ''
  loop
    select coalesce(jsonb_agg(jsonb_build_object(
             'karyawan_id', c.karyawan_id,
             'karyawan_nama', c.karyawan_nama,
             'qty', c.qty) order by c.created_at, c.id), '[]'::jsonb)
      into v_queue
    from (
      select j.id, j.created_at, j.karyawan_id,
             coalesce(k.nama, '—') as karyawan_nama,
             sum(coalesce((it ->> 'jumlah')::numeric, 0))::integer as qty
      from public.gaji_jahit j
      left join public.karyawan k on k.id = j.karyawan_id
      cross join lateral jsonb_array_elements(coalesce(j.kartu_items, '[]'::jsonb)) it
      where j.gajian_id = p_gajian_id
        and it ->> 'kode' = v_kode
        and coalesce((it ->> 'jumlah')::numeric, 0) > 0
      group by j.id, j.created_at, j.karyawan_id, k.nama
    ) c;

    continue when jsonb_array_length(v_queue) = 0;

    v_idx := 0;
    v_remaining := coalesce((v_queue -> 0 ->> 'qty')::integer, 0);
    v_any := false;

    for v_card in
      select id, qty from public.jahit_cards
      where kode_produk = v_kode and status <> 'done'
      order by created_at
      for update
    loop
      while v_idx < jsonb_array_length(v_queue) and v_remaining <= 0 loop
        v_idx := v_idx + 1;
        v_remaining := coalesce((v_queue -> v_idx ->> 'qty')::integer, 0);
      end loop;
      exit when v_idx >= jsonb_array_length(v_queue);
      v_cur := v_queue -> v_idx;

      update public.jahit_cards
      set status = 'done',
          karyawan_id = (v_cur ->> 'karyawan_id')::uuid,
          karyawan_nama = v_cur ->> 'karyawan_nama',
          assigned_at = now(),
          moved_to_progress_at = now(),
          moved_to_finishing_at = now(),
          done_at = now(),
          updated_at = now()
      where id = v_card.id;

      v_updated := v_updated + 1;
      v_any := true;
      v_remaining := v_remaining - coalesce(v_card.qty, 0);
    end loop;

    if v_any then
      v_synced := v_synced || v_kode;
    end if;
  end loop;

  return jsonb_build_object('updated_cards', v_updated, 'kode_synced', to_jsonb(v_synced));
end;
$$;

commit;
