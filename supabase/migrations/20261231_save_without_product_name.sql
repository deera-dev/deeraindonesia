-- Fungsi simpan tanpa nama produk. Jalankan SEBELUM deploy edge function admin-cmt, admin-produksi, produk-crud.
-- Aman untuk app live: fungsi lama yang memakai nama tetap ada, data tidak berubah.
-- Selama kolom products.nama masih ada, produk baru otomatis memakai kode sebagai nama.
-- Undo: supabase/after-go-live/undo-save-without-product-name.sql
begin;

set local lock_timeout = '5s';

alter table public.produksi_batch alter column nama_produk drop not null;
alter table public.jahit_cards alter column nama_produk drop not null;
alter table public.cmt_jahit_kirim alter column nama_produk drop not null;
alter table public.cmt_setoran_full alter column nama_produk drop not null;
alter table public.gaji_qc alter column nama_produk drop not null;
alter table public.sampel_kiriman_item alter column nama drop not null;

create or replace function public.fill_product_nama_from_kode()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if nullif(btrim(new.nama), '') is null then
    new.nama := new.kode;
  elsif tg_op = 'UPDATE' and new.kode <> old.kode and new.nama = old.kode then
    new.nama := new.kode;
  end if;
  return new;
end;
$$;

drop trigger if exists fill_product_nama_from_kode on public.products;
create trigger fill_product_nama_from_kode
  before insert or update of kode, nama on public.products
  for each row execute function public.fill_product_nama_from_kode();

create or replace function public.save_product(
  p_is_edit boolean,
  p_original_kode text,
  p_final_kode text,
  p_image text,
  p_seri_warna text,
  p_video text,
  p_detail jsonb,
  p_bahan text,
  p_variants jsonb,
  p_hpp integer,
  p_warna text[],
  p_warna_renames jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_before jsonb;
  v_row public.products%rowtype;
  v_user_email text;
  v_user_name text;
  v_rename jsonb;
  v_warna_list text[];
  v_active_sizes text[];
  v_existing_pairs text[];
  v_orphan_warna text;
  v_orphan_size text;
begin
  if p_final_kode is null or btrim(p_final_kode) = '' then
    raise exception 'Kode produk wajib diisi';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  if p_is_edit then
    select to_jsonb(products.*) into v_before
    from public.products where kode = p_original_kode;

    update public.products set
      kode = p_final_kode,
      image = p_image,
      seri_warna = p_seri_warna,
      video = p_video,
      detail = p_detail,
      bahan = btrim(p_bahan),
      variants = p_variants,
      hpp = p_hpp,
      warna = p_warna
    where kode = p_original_kode
    returning * into v_row;

    if not found then
      raise exception 'Produk % tidak ditemukan', p_original_kode;
    end if;

    insert into public.product_history
      (action, category, kode, nama, snapshot, before_snapshot, user_email, user_name)
    values
      ('edit', 'produk', p_final_kode, p_final_kode, to_jsonb(v_row), v_before, v_user_email, v_user_name);

    if jsonb_array_length(coalesce(p_warna_renames, '[]'::jsonb)) > 0 then
      for v_rename in select * from jsonb_array_elements(p_warna_renames)
      loop
        perform public.rename_produk_warna(p_original_kode, v_rename ->> 'from', v_rename ->> 'to');
      end loop;
    end if;
  else
    insert into public.products
      (kode, image, seri_warna, video, detail, bahan, variants, hpp, warna)
    values
      (p_final_kode, p_image, p_seri_warna, p_video, p_detail, btrim(p_bahan), p_variants, p_hpp, p_warna)
    returning * into v_row;

    insert into public.product_history
      (action, category, kode, nama, snapshot, user_email, user_name)
    values
      ('tambah', 'produk', p_final_kode, p_final_kode, to_jsonb(v_row), v_user_email, v_user_name);
  end if;

  v_warna_list := case when coalesce(array_length(p_warna, 1), 0) > 0 then p_warna else array['_'] end;
  select coalesce(array_agg(elem ->> 'size'), '{}')
    into v_active_sizes
  from jsonb_array_elements(p_variants) elem;

  select coalesce(array_agg(size || '__' || warna), '{}')
    into v_existing_pairs
  from public.stok_warna where kode = p_final_kode;

  insert into public.stok_warna (kode, size, warna, gudang, cideng, tegalgubug, ngorder, updated_at)
  select p_final_kode, s.size, w.warna, 0, 0, 0, 0, now()
  from unnest(v_active_sizes) as s(size)
  cross join unnest(v_warna_list) as w(warna)
  where not (s.size || '__' || w.warna = any(v_existing_pairs));

  if p_is_edit then
    for v_orphan_warna in
      select distinct warna from public.stok_warna
      where kode = p_final_kode and warna <> all(v_warna_list)
    loop
      if v_orphan_warna = '_' then
        delete from public.stok_warna
        where kode = p_final_kode and warna = '_'
          and gudang = 0 and cideng = 0 and tegalgubug = 0 and ngorder = 0;
      else
        delete from public.stok_warna where kode = p_final_kode and warna = v_orphan_warna;
      end if;
      delete from public.expected_stok where kode = p_final_kode and warna = v_orphan_warna;
    end loop;

    for v_orphan_size in
      select distinct size from public.stok_warna
      where kode = p_final_kode and size <> all(v_active_sizes)
    loop
      delete from public.stok_warna where kode = p_final_kode and size = v_orphan_size;
      delete from public.expected_stok where kode = p_final_kode and size = v_orphan_size;
    end loop;
  end if;

  return to_jsonb(v_row);
end;
$$;

create or replace function public.create_produksi_batch(
  p_kode text,
  p_bahan text,
  p_variants jsonb,
  p_warna text[],
  p_hpp integer,
  p_batch_no text,
  p_tanggal date,
  p_total_kain integer,
  p_sizes jsonb,
  p_bahan_dipakai jsonb,
  p_hpp_snapshot jsonb,
  p_hpp_per_item integer,
  p_catatan text,
  p_upah_jahit integer,
  p_tukang_potong_id uuid,
  p_tukang_potong_nama text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_batch_id uuid;
  v_sz jsonb;
  v_w jsonb;
begin
  if p_kode is null or btrim(p_kode) = '' then
    raise exception 'Kode produk wajib diisi';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  insert into public.products (kode, bahan, hpp, variants, warna)
  values (p_kode, p_bahan, p_hpp, p_variants, coalesce(p_warna, array[]::text[]))
  on conflict (kode) do update set
    bahan = excluded.bahan,
    hpp = excluded.hpp,
    variants = excluded.variants,
    warna = excluded.warna;

  insert into public.produksi_batch
    (batch_no, kode_produk, tanggal_produksi, total_kain, sizes,
     bahan_dipakai, hpp_snapshot, hpp_per_item, catatan, upah_jahit,
     tukang_potong_id, tukang_potong_nama)
  values
    (p_batch_no, p_kode, p_tanggal, p_total_kain, coalesce(p_sizes, '[]'::jsonb),
     coalesce(p_bahan_dipakai, '[]'::jsonb), p_hpp_snapshot, p_hpp_per_item, p_catatan,
     coalesce(p_upah_jahit, 0), p_tukang_potong_id, p_tukang_potong_nama)
  returning id into v_batch_id;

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
    (action, category, kode, nama, snapshot, user_email, user_name)
  values
    ('batch-produksi', 'produksi', p_kode, p_kode,
     jsonb_build_object(
       'batch_no', p_batch_no, 'tanggal', p_tanggal, 'total_kain', p_total_kain,
       'sizes', p_sizes, 'catatan', p_catatan
     ),
     v_user_email, v_user_name);

  return jsonb_build_object('id', v_batch_id, 'kode', p_kode);
end;
$$;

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

create or replace function public.create_setoran_full(
  p_nama_vendor text,
  p_kode_produk text,
  p_tanggal_setor date,
  p_items jsonb,
  p_harga_upah integer,
  p_catatan text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_email text;
  v_user_name text;
  v_item jsonb;
  v_total_qty integer := 0;
  v_total_upah integer;
  v_setoran_id uuid;
  v_warna text;
  v_qty integer;
begin
  if p_nama_vendor is null or btrim(p_nama_vendor) = '' then
    raise exception 'Nama vendor wajib diisi.';
  end if;
  if p_kode_produk is null or btrim(p_kode_produk) = '' then
    raise exception 'Kode produk wajib diisi.';
  end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then
    raise exception 'Isi minimal 1 baris size/warna dengan qty > 0.';
  end if;

  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_user_email, v_user_name
  from public.profiles where id = auth.uid();

  select coalesce(sum(coalesce((elem ->> 'qty')::integer, 0)), 0)
    into v_total_qty
  from jsonb_array_elements(p_items) elem;

  v_total_upah := v_total_qty * coalesce(p_harga_upah, 0);

  insert into public.cmt_setoran_full
    (nama_vendor, kode_produk, tanggal_setor, items, harga_upah,
     total_upah, catatan, created_by, created_by_name)
  values
    (btrim(p_nama_vendor), btrim(p_kode_produk), p_tanggal_setor, p_items,
     coalesce(p_harga_upah, 0), v_total_upah, p_catatan, v_user_email, v_user_name)
  returning id into v_setoran_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_warna := coalesce(nullif(v_item ->> 'warna', ''), '_');
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);

    perform public.increment_stok_gudang(btrim(p_kode_produk), v_item ->> 'size', v_warna, v_qty);

    insert into public.stok_masuk_log
      (kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
       cmt_setoran_full_id, created_by, created_by_name)
    values
      (btrim(p_kode_produk), v_item ->> 'size', v_warna, v_qty, 0, 0, v_qty,
       v_setoran_id, v_user_email, v_user_name);
  end loop;

  insert into public.product_history
    (action, category, kode, nama, snapshot, user_email, user_name)
  values
    ('cmt-full-setor', 'produksi', btrim(p_kode_produk),
     btrim(p_nama_vendor) || ' · ' || v_total_qty::text || ' pcs',
     jsonb_build_object(
       'nama_vendor', btrim(p_nama_vendor), 'kode_produk', btrim(p_kode_produk),
       'tanggal_setor', p_tanggal_setor, 'items', p_items,
       'harga_upah', coalesce(p_harga_upah, 0), 'total_upah', v_total_upah, 'catatan', p_catatan
     ),
     v_user_email, v_user_name);

  return jsonb_build_object('id', v_setoran_id, 'total_qty', v_total_qty, 'total_upah', v_total_upah);
end;
$$;

notify pgrst, 'reload schema';

commit;

select count(*) as fungsi_baru_terpasang, 'harus 4' as hasil_yang_benar
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('save_product', 'create_produksi_batch', 'update_produksi_batch', 'create_setoran_full')
  and not (coalesce(p.proargnames, '{}') && array['p_nama', 'p_nama_produk']);
