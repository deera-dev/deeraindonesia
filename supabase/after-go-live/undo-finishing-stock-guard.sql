-- Undoes 20261231_finishing_stock_guard.sql. Rows logged with 0 added pieces stay; they change no stock.

begin;
set local lock_timeout = '5s';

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
  v_qty integer;
  v_email text;
  v_name text;
  v_count integer := 0;
begin
  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_email, v_name
  from public.profiles where id = auth.uid();

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb))
  loop
    v_qty := coalesce((v_row ->> 'qtyDitambahkan')::integer, 0);
    continue when v_qty <= 0;

    perform public.increment_stok_gudang(
      p_kode => v_row ->> 'kode',
      p_size => v_row ->> 'size',
      p_warna => v_row ->> 'warna',
      p_delta => v_qty
    );

    if coalesce(v_row ->> 'cardId', '') <> '' then
      update public.jahit_cards
      set status = 'done', done_at = now(), updated_at = now()
      where id = (v_row ->> 'cardId')::uuid;
    elsif coalesce(v_row ->> 'cmtKirimId', '') <> '' then
      update public.cmt_jahit_kirim
      set status = 'selesai', updated_at = now()
      where id = (v_row ->> 'cmtKirimId')::uuid;
    end if;

    insert into public.stok_masuk_log (
      kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
      jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name
    ) values (
      v_row ->> 'kode',
      v_row ->> 'size',
      v_row ->> 'warna',
      coalesce((v_row ->> 'qtyKartu')::integer, 0),
      coalesce((v_row ->> 'stokSaatIni')::integer, 0),
      coalesce((v_row ->> 'terjualSaatIni')::integer, 0),
      v_qty,
      nullif(v_row ->> 'cardId', '')::uuid,
      nullif(v_row ->> 'cmtKirimId', '')::uuid,
      p_gajian_finishing_id,
      v_email,
      v_name
    );
    perform public.log_history(
      p_action => 'stok-masuk-finishing',
      p_category => 'stok',
      p_kode => v_row ->> 'kode',
      p_nama => null,
      p_snapshot => jsonb_build_object(
        'size', v_row ->> 'size',
        'warna', v_row ->> 'warna',
        'lokasi', 'gudang',
        'qty_ditambahkan', v_qty,
        'stok_sebelum', coalesce((v_row ->> 'stokSaatIni')::integer, 0),
        'sumber', 'gajian-finishing',
        'gajian_finishing_id', p_gajian_finishing_id
      ),
      p_before => null
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

commit;
