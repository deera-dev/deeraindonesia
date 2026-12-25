-- Bug: POS kadang bikin baris sales DOBEL (ditemukan live: 2 pasang
-- transaksi identik hari ini, created_at sama persis sampai milidetik).
-- Akar masalah: koneksi di pasar sering flaky -- createSale() mengirim
-- insert ke Supabase, request-nya BISA SUKSES di server tapi responnya
-- tidak sampai ke browser (device Android/mobile data). Baris lokal
-- (IndexedDB) tetap berstatus "pending". Begitu koneksi balik, listener
-- `online` di App.jsx otomatis panggil flushPendingSales() (lib/sync.js)
-- yang insert ULANG baris "pending" yang sama -- tidak ada yang mencegah
-- createSale() (percobaan pertama, masih berjalan lambat di background)
-- dan flushPendingSales() (percobaan kedua) jalan BARENGAN utk baris
-- lokal yang sama. Dikonfirmasi lewat Supabase edge logs: utk salah satu
-- pasang duplikat, RPC apply_stok_adjustments bahkan terpanggil DUA KALI
-- hanya berjarak ~460ms -- artinya stok juga sempat terpotong dobel,
-- bukan cuma baris sales yang dobel.
--
-- Fix: client_ref -- UUID yang di-generate SEKALI di browser saat
-- transaksi dibuat (createSale/createRetur), disimpan di baris lokal
-- SEJAK AWAL. Setiap percobaan insert (baik dari createSale() langsung
-- maupun dari flushPendingSales() yang retry) mengirim client_ref yang
-- SAMA via upsert(...).onConflict('client_ref'). Constraint UNIQUE di
-- bawah ini yang menjamin di level database: percobaan kedua utk
-- client_ref yang sama TIDAK PERNAH membuat baris baru, apapun race
-- yang terjadi di sisi klien.
ALTER TABLE sales ADD COLUMN IF NOT EXISTS client_ref uuid;

CREATE UNIQUE INDEX IF NOT EXISTS sales_client_ref_unique_idx
  ON sales (client_ref)
  WHERE client_ref IS NOT NULL;
