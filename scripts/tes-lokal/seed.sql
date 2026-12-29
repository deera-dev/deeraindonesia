-- Data contoh buatan untuk tes lokal. Bukan data asli.
INSERT INTO public.products (kode, nama, bahan, hpp, variants, warna, position, created_at)
SELECT
  format('D-%s-TES', lpad(i::text, 3, '0')),
  format('Gamis Contoh %s', i),
  'TES',
  90000,
  '[{"size":"Midi","harga":150000,"ld":110,"pb":130},{"size":"Midi Jumbo","harga":160000,"ld":120,"pb":130},{"size":"Gamis","harga":170000,"ld":110,"pb":140},{"size":"Gamis Jumbo","harga":180000,"ld":120,"pb":140}]'::jsonb,
  ARRAY['HITAM','MAROON','NAVY','SAGE'],
  i,
  now() - (i || ' days')::interval
FROM generate_series(1, 70) AS i;

INSERT INTO public.stok_warna (kode, size, warna, gudang, cideng, tegalgubug, ngorder, updated_at)
SELECT p.kode, s.size, w.warna, 5, 2, 1, 0, now()
FROM public.products p
CROSS JOIN (VALUES ('Midi'), ('Midi Jumbo'), ('Gamis'), ('Gamis Jumbo')) AS s(size)
CROSS JOIN (VALUES ('HITAM'), ('MAROON'), ('NAVY'), ('SAGE')) AS w(warna);

INSERT INTO public.expected_stok (kode, size, warna, expected_qty, updated_at)
SELECT kode, size, warna, 10, now() FROM public.stok_warna;

INSERT INTO public.pelanggan (nama, no_hp, alamat)
SELECT format('Pembeli Contoh %s', i), format('0800000%s', lpad(i::text, 4, '0')), 'Alamat contoh'
FROM generate_series(1, 20) AS i;

INSERT INTO public.sales (date, created_at, type, location, buyer_name, pelanggan_id, items, total, discount, created_by_email, created_by_name)
SELECT current_date - (i % 30), now() - (i || ' hours')::interval, 'sale',
  (ARRAY['gudang','cideng','tegalgubug'])[1 + i % 3],
  format('Pembeli Contoh %s', 1 + i % 20),
  (SELECT p.id FROM public.pelanggan p WHERE p.nama = format('Pembeli Contoh %s', 1 + i % 20)),
  jsonb_build_array(jsonb_build_object('kode', format('D-%s-TES', lpad((1 + i % 70)::text, 3, '0')), 'nama', 'Gamis Contoh', 'size', 'Midi', 'warna', jsonb_build_array(jsonb_build_object('nama', 'HITAM', 'qty', 1)), 'harga', 150000, 'qty', 1, 'hpp', 90000)),
  150000, 0, 'tester@deera.id', 'TESTER'
FROM generate_series(1, 1200) AS i;
