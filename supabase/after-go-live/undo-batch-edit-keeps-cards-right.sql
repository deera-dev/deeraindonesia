-- Undo of 20261231_batch_edit_keeps_cards_right.sql. Put the older admin-produksi function back
-- first, because the newer one calls sync_batch_jahit_cards. Data stays as it is.

begin;
set local lock_timeout = '5s';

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

drop function if exists public.sync_batch_jahit_cards(uuid, text, jsonb);

commit;
