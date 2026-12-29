-- Hanya membaca, tidak mengubah apa pun. Cek database sebelum memasang dan sebelum menghapus nama produk.
with expected(signature, known_md5) as (
  values
    ('analytics_forecast(p_from date, p_to date, p_location text, p_kode text, p_granularity text, p_alpha numeric, p_lookback_periods integer, p_restock_horizon_periods integer)', array['23f47f94a8c77796fecfe5de0258954b']),
    ('analytics_overview(p_from date, p_to date, p_location text, p_kode text)', array['f07dffc2a022eafa9ae8dc00848b9cfb']),
    ('analytics_production(p_from date, p_to date, p_kode text)', array['6aee1d5f93720b5dd21eaf6037f9e24b', '63b30fa4f54337f7d606195b1e9f3435']),
    ('analytics_trend(p_from date, p_to date, p_location text, p_kode text, p_granularity text)', array['d194077db2dbb67ac263e79e01c2cba0']),
    ('create_kirim_cmt_jahit(p_kirim_no text, p_nama_vendor text, p_tanggal_kirim date, p_estimasi_selesai date, p_harga_upah integer, p_catatan text, p_groups jsonb)', array['c3e15ed162ba465b3f7488fb36bda950']),
    ('create_kiriman(p_toko_id uuid, p_tanggal date, p_catatan text, p_items jsonb)', array['21731dcd9078e675dc2efbc39875cd4e']),
    ('create_produksi_batch(p_kode text, p_nama text, p_bahan text, p_variants jsonb, p_warna text[], p_hpp integer, p_batch_no text, p_tanggal date, p_total_kain integer, p_sizes jsonb, p_bahan_dipakai jsonb, p_hpp_snapshot jsonb, p_hpp_per_item integer, p_catatan text, p_upah_jahit integer, p_tukang_potong_id uuid, p_tukang_potong_nama text)', array['4923d6ec0780ea2823dd7c5a2a2aef24']),
    ('create_setoran_full(p_nama_vendor text, p_kode_produk text, p_nama_produk text, p_tanggal_setor date, p_items jsonb, p_harga_upah integer, p_catatan text)', array['0f7f3a7649b1a2373ee03c6fb06cd37b']),
    ('delete_product_cascade(p_kode text, p_sumber text)', array['329c0c475ffbf96bc3187f93f9d17643']),
    ('save_product(p_is_edit boolean, p_original_kode text, p_final_kode text, p_nama text, p_image text, p_seri_warna text, p_video text, p_detail jsonb, p_bahan text, p_variants jsonb, p_hpp integer, p_warna text[], p_warna_renames jsonb)', array['0e334d55652d0de0b0283ab363918377', 'e815800b5074a9476e554ce581ab3a19']),
    ('save_stok_opname(p_rows jsonb)', array['7e274dd95cef2ad2cc33242ead0b5cfb']),
    ('update_produksi_batch(p_batch_id uuid, p_initial_kode text, p_kode text, p_nama text, p_tanggal date, p_total_kain integer, p_sizes jsonb, p_bahan_dipakai jsonb, p_batch_no text, p_catatan text, p_upah_jahit integer, p_tukang_potong_id uuid, p_tukang_potong_nama text, p_fallback_variants jsonb, p_fallback_warna text[])', array['e182962981f9930efab38785a8412f78'])
),
live as (
  select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as signature, p.proname, p.prosrc,
    coalesce(p.proargnames, '{}') && array['p_nama', 'p_nama_produk'] as has_name_param,
    md5(regexp_replace(regexp_replace(p.prosrc, '--[^\n]*', '', 'g'), '\s', '', 'g')) as source_md5
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f'
),
name_columns(table_name, column_name) as (
  select * from (values
    ('products', 'nama'),
    ('produksi_batch', 'nama_produk'),
    ('jahit_cards', 'nama_produk'),
    ('cmt_jahit_kirim', 'nama_produk'),
    ('cmt_setoran_full', 'nama_produk'),
    ('gaji_qc', 'nama_produk'),
    ('sampel_kiriman_item', 'nama')
  ) as c(table_name, column_name)
),
report(position, bagian, hal, hasil) as (
  select 1, 'Fungsi', split_part(e.signature, '(', 1),
    case when l.signature is null then 'TIDAK ADA'
      when l.source_md5 = any(e.known_md5) then 'sama dengan repo'
      else 'BEDA dengan repo' end
  from expected e left join live l on l.signature = e.signature
  union all
  select 2, 'Fungsi lain yang menyebut nama produk', l.signature, 'PERLU DICEK'
  from live l
  where l.signature not in (select signature from expected)
    and (l.prosrc ~* '\mnama_produk\M'
      or (l.prosrc ~* '\m(p|pr|prod|produk|products)\.nama\M' and l.prosrc ~* '\mproducts\M')
      or l.proname in ('save_product', 'create_produksi_batch', 'update_produksi_batch', 'create_setoran_full'))
    and l.source_md5 <> all (array(
      select source_md5 from live
      where proname in ('save_product', 'create_produksi_batch', 'update_produksi_batch', 'create_setoran_full')
        and not has_name_param))
  union all
  select 3, 'Kolom nama', n.table_name || '.' || n.column_name,
    case when c.column_name is null then 'tidak ada'
      when c.is_nullable = 'YES' then 'ada, boleh kosong'
      else 'ada, wajib isi' end
  from name_columns n
  left join information_schema.columns c
    on c.table_schema = 'public' and c.table_name = n.table_name and c.column_name = n.column_name
  union all
  select 4, 'View, index, atau aturan yang bergantung ke kolom nama', pg_describe_object(d.classid, d.objid, d.objsubid),
    'ada'
  from name_columns n
  join pg_attribute a on a.attrelid = to_regclass('public.' || n.table_name) and a.attname = n.column_name
  join pg_depend d on d.refobjid = a.attrelid and d.refobjsubid = a.attnum
  where d.classid <> 'pg_attrdef'::regclass
  union all
  select 5, 'Produk', 'Produk tanpa bahan yang punya nama sendiri', count(*)::text
  from public.products
  where nullif(btrim(bahan), '') is null and upper(btrim(nama)) not in ('', upper(kode))
  union all
  select 6, 'Produk tanpa bahan', kode, nama
  from public.products
  where nullif(btrim(bahan), '') is null and upper(btrim(nama)) not in ('', upper(kode))
)
select bagian, hal, hasil from report order by position, hal;
