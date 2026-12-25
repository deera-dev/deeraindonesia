# Audit M6 — POS (apps/pos)

> Dibuat 2026-12-24, sebelum porting kode, sesuai kewajiban "Audit & Optimasi
> DULU" di `docs/decisions/stack-rewrite-2026.md` §2. Semua temuan dibaca dari
> kode di branch `refactor` (dibandingkan dengan `master` bila perlu).
> Database production TIDAK disentuh. Tidak ada perilaku yang diubah tanpa
> persetujuan Denny.

## 1. Ukuran & kondisi awal

- 85 file sumber `.js/.jsx` (±12.200 baris), 69 file test, 1035 test hijau.
  0 file TypeScript.
- 7 fitur: `kasir`, `keep`, `laporan` (terbesar: `LaporanBep.jsx` 762 baris,
  `EditSaleModal.jsx` 799 baris), `pelanggan`, `penjualan`, `riwayat`,
  `foto-cantik`. Di `master` sudah ada fitur ke-8, `surat-jalan` (PR #184,
  #185), yang belum masuk `refactor`.
- Inti offline: `lib/db.js` (Dexie, 4 versi skema), `lib/sync.js`,
  `hooks/useProducts.js`, `features/penjualan/hooks.js`.
- Routing `react-router-dom` v7 (4 route), Tailwind `skin-*`, belum Aurum.
- Akses DB: 33 `.from()` + 1 `.rpc()` (`apply_stok_adjustments`) langsung
  dari browser, 1 Edge Function (`notify-sale`).

## 2. Temuan

### 2.1 🔴 Stok server bisa tidak berkurang walau transaksi tersimpan

`features/penjualan/hooks.js` dan `lib/sync.js` (`flushPendingSales`)
menyimpan transaksi dalam dua request terpisah: insert `sales` dulu, lalu
RPC `apply_stok_adjustments`. `applyStokToSupabase()` menelan error
(cuma `console.warn`), jadi kalau RPC gagal (sinyal pasar putus tepat di
antara dua request), transaksi tetap ditandai `synced` dan stok di server
tidak pernah dikurangi. Tidak ada retry. Akibatnya stok di server lebih
banyak dari kenyataan, sama dengan keluhan "stok sering kelebihan"
(24 Des). Hal yang sama berlaku untuk hapus transaksi, retur, dan edit
transaksi (`applyStokToSupabase(reversed)` / `stockDiff`).

Kode ini sama persis di `master` (aplikasi live).

✅ **Diperbaiki di `master` lewat PR #206 (24 Des)**: RPC baru `create_sale_with_stok`, `update_sale_with_stok`, `delete_sale_with_stok` menyimpan transaksi + stok dalam satu transaksi database, dan kirim/batal keep sekarang wajib online. Masuk `refactor` di sync berikutnya; konversi TS inti offline harus mengikuti cara baru ini.

Usulan: satu RPC Postgres yang insert `sales` + terapkan `stok_adjustments`
dalam satu transaksi, dengan `client_ref` sebagai kunci idempoten (kalau
`client_ref` sudah ada, tidak ada yang diubah lagi). Client cukup memanggil
RPC itu; gagal = tetap `pending`, dicoba lagi saat sync. Butuh migrasi DB
production, jadi **menunggu persetujuan Denny**. Sementara itu bisa dibuat
laporan baca-saja yang membandingkan `sales.stok_adjustments` dengan stok,
kalau Denny mau tahu seberapa sering ini terjadi.

### 2.2 🟠 Komponen Laporan memanggil Supabase langsung

`LaporanBep.jsx`, `LaporanRingkasan.jsx`, dan `LaporanPasar.jsx` import
`supabase` dan memanggil `.from()` di dalam `useEffect`, melanggar aturan
Dependency Inversion (CLAUDE.md §4, §7). `LaporanBep` dan
`LaporanRingkasan` mengambil 5 query yang sama persis (`lokasi_pasar_biaya`,
`sales`, `hpp_template`, `bahan_pembelian`, `bahan_pinjam`). Usulan: pindah
ke `features/laporan/api.ts` + `queries.ts` (satu query bersama), tanpa
mengubah tampilan. Ditunda sampai `master` di-sync ke `refactor`, karena
`LaporanPage`/`SaleCard`/`TabTransaksi` ikut berubah di `master`.

✅ **Selesai (24 Des)**: semua `.from()` di tiga komponen itu pindah ke
`features/laporan/api.ts` (`fetchBepSources`, `upsertBiayaPasar`,
`fetchPasarHistorySales`), diekspos lewat `hooks.ts`. Query dan urutannya
sama persis. Belum dibungkus TanStack Query (masih `useEffect` seperti
sebelumnya) supaya perilaku tidak berubah; itu bisa jadi langkah terpisah.

### 2.3 🟡 Tanggal pakai UTC di dua tempat

`toISOString()` dipakai untuk tanggal lokal (dilarang CLAUDE.md §13):

- `features/riwayat/utils.js` `presetToDates()`: preset "Hari Ini" antara
  00.00–07.00 WIB memfilter tanggal kemarin.
- `features/kasir/hooks.js`: tanggal di struk yang langsung tampil setelah
  bayar juga kemarin kalau transaksi sebelum 07.00 WIB. Tanggal yang
  disimpan ke `sales` sudah benar (`localDateStr`).

- `features/laporan/components/FilterBar`: batas tanggal maksimum (`max`) di pilihan tanggal memakai tanggal UTC, jadi sebelum 07.00 WIB tanggal hari ini belum bisa dipilih.
- `features/laporan/components/LaporanPasar`: laporan pasar "Hari Ini" memfilter tanggal UTC, jadi sebelum 07.00 WIB yang tampil transaksi kemarin.
- `features/laporan/pages/LaporanPage`: tanggal awal pilihan "Tanggal" dan "Rentang" juga tanggal UTC.

✅ Diperbaiki di `refactor` (rencana UX POS tahap 0): semua tempat di atas plus `LaporanKeuangan` (kunci minggu dan nama file) memakai `shared/lib/localDate.ts`. `usePasarNotification` sudah benar (geser jam WIB) dan tidak diubah. Untuk `master` menunggu keputusan Denny.

### 2.4 🟡 Pengaturan printer di `localStorage` manual

`shared/components/Struk.jsx` membaca/menulis 6 kunci pengaturan printer
langsung ke `localStorage` (dilarang CLAUDE.md §13). Usulan: Zustand
`persist` dengan nama kunci yang sama supaya pengaturan kasir tidak hilang.
`lib/sync.js` juga memakai `localStorage` untuk daftar transaksi terhapus,
tapi itu bagian inti sync yang sengaja tidak disentuh.

✅ Sebagian (rencana UX POS tahap 3): pengaturan pindah ke jendela "Pengaturan Printer" di tombol profil; baca/tulis `localStorage` sekarang di `shared/lib/printerSettings.ts` (bukan di komponen), dengan kunci yang sama supaya pengaturan kasir tidak hilang. Belum Zustand `persist`, karena `persist` menyimpan satu kunci JSON dan butuh migrasi dari 5 kunci lama.

### 2.5 🟡 Fitur `foto-cantik` baca tabel Studio

`features/foto-cantik/api.js` baca `ai_generation_sets`/`ai_generations`
langsung. Tabel itu milik Studio (M7). Tetap jalan, tapi kalau skema Studio
berubah POS ikut rusak. Usulan: nanti lewat Edge Function Studio yang sudah
ada, setelah M7 selesai dites Denny.

### 2.6 ✅ Sudah diperbaiki di audit ini

- `tailwind.config.js` POS hanya memindai `.js/.jsx`, padahal
  `packages/shared` sudah TypeScript. Kelas Tailwind di komponen shared
  (Toast, konfirmasi logout, input password) hilang di build `refactor`.
  Diperbaiki: ikut memindai `.ts/.tsx` (sama seperti fix Finance PR #195).
  `master` tidak kena karena shared di sana masih `.js`.

## 3. Ketergantungan

- `refactor` belum berisi perubahan POS terbaru dari `master`: surat jalan
  PDF di Riwayat (#184, #185, #186 yang juga menambah
  `packages/shared/lib/suratJalanPdf.js`) dan struk setelah retur (#196).
  File yang disentuh perubahan itu (`laporan`, `pelanggan`, `penjualan`,
  `StrukContent`, `surat-jalan`, `shared/lib/returUtils`) **tidak dikonversi
  dulu** sampai sync `master` → `refactor` berikutnya (tugas sesi refactor),
  supaya tidak ada konflik dan perbaikan master tidak hilang.
- Inti offline (`lib/db.js`, `lib/sync.js`, `hooks/useProducts.js`,
  `features/penjualan/hooks.js`) dikonversi paling akhir, tanpa mengubah
  logika, dan dites di hari pasar beneran.

## 4. Urutan kerja M6

| # | Isi | Status |
|---|---|---|
| 1 | Audit ini + fix Tailwind + bootstrap TypeScript (`tsconfig`, `typecheck`) + data layer `riwayat`, `foto-cantik`, `keep` ke TS + Zod | 🟡 PR ini |
| 2 | Komponen `riwayat`, `keep`, `kasir` + komponen/hook bersama POS ke TS | 🟡 #204 merge, #207 dan berikutnya |
| 3 | Setelah sync master: `laporan` (2.2), `pelanggan`, `surat-jalan`, struk | ✅ `pelanggan`, `surat-jalan`, `returUtils`, `laporan`, struk selesai |
| 4 | RPC transaksi atomik (2.1) | ✅ Di `master` (#206), sudah masuk `refactor` |
| 5 | Inti offline ke TS tanpa ubah logika | ✅ `db`, `sync`, `useProducts`, `penjualan` (setelah #206 masuk refactor) |
| 6 | `react-router-dom` → TanStack Router | ✅ `src/router.tsx`, tanpa lazy load (POS harus jalan offline) |
| 7 | Aurum | ✅ semua layar POS (#228, #229, #233, PR terakhir); token `skin-*` ditahan sampai komponen bersama ikut Aurum |
| 8 | Verifikasi di hari pasar beneran (Cideng/Tegalgubug) | 🔲 |
