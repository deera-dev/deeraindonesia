# Rencana Scale Up Deera Indonesia (Desember 2026)

Dokumen ini menjawab satu pertanyaan: **apa yang perlu dibenahi supaya
deeraindonesia tetap cepat, tidak salah data, dan mudah dikembangkan
saat datanya dan fiturnya terus bertambah.**

Cakupan: performa, data yang terus bertambah, keandalan, dan struktur kode.
Server dan biaya (Vercel, paket Supabase) sengaja **tidak** dibahas di sini
(keputusan Denny, 26 Des 2026). Keamanan database dibahas terpisah oleh
audit RLS dan tidak ditulis di repo publik ini.

Pedoman: aplikasi ini untuk **meringkas dan mempercepat kerja**. Setiap
perbaikan harus terasa di pemakaian sehari-hari, bukan sekadar angka.

Semua angka di bawah diukur 26 Des 2026 dari branch `refactor` (ukuran
bundle) dan database production (cuma dibaca, tidak ada yang diubah).

---

## 1. Ringkasan: 5 hal paling penting

| # | Masalah | Kenapa penting | Prioritas |
|---|---|---|---|
| 1 | Data dibaca tanpa paginasi padahal Supabase cuma mengirim **maks 1000 baris** per permintaan | `expected_stok` sudah 1086 baris, `stok_warna` 942 baris. Halaman yang membaca semua baris akan **diam-diam kehilangan data** (tanpa error) | P0 |
| 2 | Fungsi database `get_buku_potongan` rata-rata 2,4 detik, paling lama 7,2 detik | Batas waktu query untuk user login adalah **8 detik**. Sedikit lagi data bertambah, halaman Stok Opname / Buku Potongan akan gagal | P0 |
| 3 | `analytics_production` rata-rata 2 detik, paling lama 8 detik | Sama: sudah menyentuh batas 8 detik | P0 |
| 4 | POS satu file JavaScript 1,35 MB dan tidak bisa dibuka ulang saat offline | HP kasir di pasar harus unduh semuanya sekaligus; kalau halaman ter-refresh tanpa sinyal, POS tidak terbuka | P1 |
| 5 | Studio belum dipecah per halaman (870 KB sekaligus) dan sebagian gambar dimuat ukuran asli | Studio terasa lambat dibuka dan boros kuota internet | P1 |

---

## 2. Data yang terus bertambah

### 2.1 Batas 1000 baris (P0)

Supabase (PostgREST) membatasi satu permintaan `select` maksimal 1000 baris
(setelan bawaan; kode lama di `features/produk/api.ts` dan
`features/benarkan-stok/api.ts` sudah memakai paginasi 1000 karena ini).
Kalau tabelnya lebih dari 1000 baris dan kode tidak memakai `.range()`,
sisanya **hilang tanpa pesan error**.

Jumlah baris per 26 Des 2026:

| Tabel | Baris | Naik 30 hari terakhir |
|---|---|---|
| `product_history` | 5.154 | (dibaca dengan `limit`, aman) |
| `sales` | 1.153 | 184 transaksi baru |
| `expected_stok` | **1.086** | sudah lewat 1000 |
| `stok_warna` | **942** | 648 baris diubah |
| `pelanggan` | 408 | |

Tempat yang membaca **semua baris tanpa paginasi** (ada juga di `master`):

| Lokasi | Tabel | Dampak kalau lewat 1000 |
|---|---|---|
| Admin › Buku Potongan (`features/buku-potongan/api.ts`) | `expected_stok`, `stok_warna` | `expected_stok` sudah lewat: sebagian varian kemungkinan sudah tidak tampil |
| Admin › Benarkan Stok Massal (`fetchPolaBukuPotongan` tanpa kode, `features/produk/api.ts`) | `expected_stok` | pola warna sebagian produk kosong, rencana potong bisa salah |
| Admin › Stok Opname (`fetchAllStokWarna`) | `stok_warna` | sebagian stok tidak tampil |
| POS sinkron stok (`apps/pos/src/lib/sync.ts`, `syncStok`) | `stok_warna` | **paling berbahaya**: POS menghapus stok lokal lalu mengisi ulang dengan data yang terpotong, jadi sebagian varian tampil stok 0 di kasir |
| POS › Laporan BEP (`features/laporan/api.ts`, `fetchBepSources`) | `sales` | sudah lewat 1000: urut tanggal naik, jadi **transaksi terbaru** yang terpotong |
| Admin › Pelanggan (`features/pelanggan/api.ts`) | `pelanggan` | aman sampai ±1000 pelanggan |

Perbaikan:

1. Satu helper bersama `fetchAllRows(query, { pageSize: 1000 })` yang
   mengulang `.range()` sampai habis, dipakai semua tempat di atas.
2. Untuk angka ringkasan (laporan, BEP), hitung di database (RPC) dan kirim
   hasilnya saja, jangan tarik semua transaksi ke HP.
3. Tes: pura-pura tabel berisi 2.500 baris, pastikan semua baris terbaca.

Karena POS dan Admin di `master` juga kena, perbaikan ini perlu PR ke
`master` juga (menunggu persetujuan Denny).

### 2.2 Ringkasan dihitung ulang dari seluruh riwayat

Banyak fungsi (`get_sold_summary_by_variant`, `get_buku_potongan`,
`get_product_badges`, `analytics_*`) membuka **semua** baris `sales` lalu
membongkar isi `items` (JSON) setiap kali dipanggil. Sekarang masih cepat
karena baru 1.153 transaksi, tapi waktunya naik lurus dengan jumlah
transaksi.

Rencana bertahap:

1. Sekarang: tulis ulang fungsi yang paling lambat (bagian 3).
2. Saat transaksi lewat ±10.000: tabel ringkasan `sales_item_daily`
   (per hari × kode × size × warna × lokasi) yang diisi otomatis saat
   transaksi disimpan, jadi laporan cukup menjumlah ringkasan.
3. `sales.items` tetap disimpan apa adanya sebagai catatan asli.

### 2.3 Riwayat yang tidak perlu disimpan selamanya

`product_history` (5.154 baris, tabel terbesar) dan `app_notifications`
akan terus tumbuh. Belum mendesak. Nanti: arsipkan baris lebih tua dari
2 tahun ke tabel arsip, atau cukup pastikan semua pembacaan memakai
`limit` dan index tanggal.

---

## 3. Performa database

Diukur dari `pg_stat_statements` (total waktu sejak statistik terakhir
di-reset) dan Supabase advisors (performance).

| Fungsi / query | Dipanggil | Rata-rata | Paling lama | Catatan |
|---|---|---|---|---|
| `get_buku_potongan()` | 652× | 2.435 ms | 7.217 ms | P0. Untuk tiap baris `expected_stok` × 4 lokasi, fungsi menjumlah ulang semua transfer, penjualan, dan keep. Ditulis ulang: jumlahkan sekali per (kode, size, warna, lokasi) lalu gabungkan. Hasil harus sama persis |
| `analytics_production(...)` | 44× | 2.041 ms | 7.994 ms | P0, sama polanya |
| `get_kode_belum_ke_pasar()` | 132× | 437 ms | 921 ms | P1 |
| `refresh_product_badges(p_days)` | 1.855× | 158 ms | 1.856 ms | P1: dipanggil tiap halaman produk dibuka. Cukup sekali per beberapa menit |
| `get_product_sold_qty()` | 3.181× | 61 ms | 1.589 ms | P2 |
| upsert `profiles` | **41.326×** | 6 ms | 741 ms | P1: `useAuth()` menulis profil tiap kali komponen yang memakainya muncul. Cukup sekali per login |
| `get_my_notifications(p_limit)` | 27.333× | 16 ms | 1.537 ms | P2: polling notifikasi. Bisa diganti Realtime atau jeda lebih lama |
| baca `stok_warna` penuh | ±15.800× | 3-8 ms | | P2: tiap buka halaman/sinkron membaca semua stok |

Saran dari Supabase advisors:

- 70 aturan akses tabel memanggil fungsi login untuk **setiap baris**.
  Membungkusnya dengan `(select ...)` membuat fungsi itu dihitung sekali per
  query. Ini perubahan aturan akses, jadi dikerjakan bersama audit RLS.
- 14 foreign key belum punya index (mis. `sales.pelanggan_id`,
  `stok_masuk_log.*`, `gaji_*.karyawan_id`). Murah dan aman ditambah.
- 21 index belum pernah dipakai. **Jangan dihapus dulu**: datanya masih
  kecil sehingga Postgres lebih suka membaca seluruh tabel.

Catatan: query teratas di statistik (`pg_timezone_names`, pembacaan skema)
berasal dari dashboard Supabase dan pemuatan ulang skema API, bukan dari
aplikasi.

Semua perubahan di bagian ini (fungsi, index, aturan akses) menyentuh
database production, jadi **disiapkan dulu sebagai file migrasi, dites
hasilnya sama, lalu diterapkan setelah Denny setuju.**

---

## 4. Performa aplikasi (ukuran unduhan)

JavaScript yang diunduh saat aplikasi pertama dibuka (sebelum gzip / setelah
gzip), build `refactor` 26 Des 2026:

| App | File awal | Dipecah per halaman? | Catatan |
|---|---|---|---|
| Admin | 650 KB / 194 KB | Ya | Library cetak (`jspdf` 386 KB, `html2canvas` 201 KB) sudah terpisah |
| Finance | 615 KB / 184 KB | Ya | |
| Catalog | 681 KB / 202 KB | Tidak | Halaman publik untuk pembeli, paling sensitif soal kecepatan |
| Studio | 891 KB / 266 KB | **Tidak** | Semua halaman ikut terunduh di awal |
| POS | **1.382 KB / 409 KB** | Tidak (sengaja, untuk offline) | `recharts` 254 KB (cuma dipakai Laporan) ikut terunduh di awal |

Isi file awal yang sama di semua app: `react-dom` ±176 KB, Supabase ±190 KB,
`zod` ±80-90 KB, TanStack Router ±65 KB, TanStack Query ±30 KB.

Rencana:

1. **Studio**: pecah per halaman seperti Admin/Finance (P1, aman).
2. **Zod di file awal**: `zod` ikut terunduh di awal hanya karena dua cek
   kecil (`lib/supabase.ts`, `lib/appVersion.ts`) dan `catalog/env.ts`.
   Pakai `zod/mini` di sana supaya zod penuh cuma dimuat halaman yang butuh
   (P2).
3. **POS offline yang benar** (P1): `public/sw.js` POS sekarang hanya untuk
   notifikasi, tidak menyimpan file aplikasi. Akibatnya POS tidak bisa
   dibuka ulang tanpa sinyal. Tambahkan cache file aplikasi di service
   worker (sudah, tanpa library tambahan, lihat Status di bagian 7). Setelah itu POS **boleh**
   dipecah per halaman (Laporan + `recharts` terpisah) tanpa merusak offline.
   Perlu uji di hari pasar.
4. **Catalog** (P2): halaman publik memuat Supabase lengkap (login,
   realtime, storage) padahal hanya memanggil Edge Function. Ganti dengan
   `fetch` biasa ke Edge Function supaya file awal turun ±150 KB.
5. **Cache antar deploy** (P2): pisahkan library (react, supabase,
   tanstack) ke file sendiri, supaya setelah deploy HP cuma mengunduh ulang
   kode aplikasi yang berubah.

### 4.1 Gambar

`cldUrl()` (`packages/shared/lib/cloudinary.ts`) sudah menambahkan
`f_auto,q_auto` dan lebar. Admin (71 pemakaian) dan Catalog (23) sudah
memakainya. Studio memakai thumbnail sendiri di Hasil Foto, tapi 7 tempat
lain (kartu model, preset, pilihan foto konten) masih memuat ukuran asli.
Perbaikan: `cldUrl(url, { width })` sesuai ukuran tampil + `loading="lazy"`
(P1, aman, gambar non-Cloudinary otomatis dibiarkan).

### 4.2 Cache TanStack Query

Setelan bersama (`createAppQueryClient`): `staleTime` 30 detik,
`refetchOnWindowFocus: false`, `retry: 1`. Sudah wajar. Yang perlu:

- Data jarang berubah (produk, tarif, preset, template HPP) diberi
  `staleTime` lebih lama (5-10 menit) per query.
- Kunci query (query key) dibuat lewat satu pabrik per fitur, supaya
  `invalidateQueries` tidak meleset saat fitur makin banyak.

---

## 5. Keandalan

| Hal | Sekarang | Rencana | Prioritas |
|---|---|---|---|
| Laporan error | `app_errors` sudah dipasang di Studio, Catalog, Finance, POS | Pasang di Admin (sedang dikerjakan sesi lain). Lalu satu rutinitas mingguan yang merangkum error baru | P1 |
| Batas waktu query 8 detik | 2 fungsi sudah menyentuh 7-8 detik | Perbaiki bagian 3. Tambah cek mingguan: query dengan waktu maksimum > 3 detik | P0 |
| Data terpotong 1000 baris | Tidak ada peringatan | Bagian 2.1 + tes otomatis | P0 |
| Backup database | Jalan tiap malam 02:00 WIB | Uji **pulihkan** backup ke project percobaan sekali, catat langkahnya di `docs/operations/backup-database.md` | P1 |
| POS offline | Hanya jalan kalau tab tidak tertutup | Bagian 4 nomor 3 | P1 |
| Uji hari pasar | Belum terjadwal | Daftar cek singkat untuk Senin/Kamis (Cideng) dan Jumat (Tegalgubug): transaksi, retur, keep, struk, sinkron stok | P1 |
| Tes dengan database | Belum ada | `docs/operations/tes-lokal.md`: Supabase lokal + data contoh + tes browser Transfer (26 Des 2026). Berikutnya: tambah alur kasir POS dan gajian | P1 |
| Tes otomatis | Ada di semua app, jalan di CI | Tambah tes "lebih dari 1000 baris" dan tes alur lintas app di M8 | P2 |

---

## 6. Struktur kode supaya mudah dikembangkan

| Hal | Sekarang | Rencana | Prioritas |
|---|---|---|---|
| Hasil coverage ikut masuk repo | 751 file di `apps/*/coverage` dan `packages/shared/coverage` | Hapus dari git dan tambahkan `coverage` ke `.gitignore` | P1, aman |
| Pola baca data | Tiap fitur menulis paginasi sendiri (atau lupa) | Helper `fetchAllRows` bersama (bagian 2.1) | P0 |
| Akses database dari browser | Admin masih ±107 `.from()` + ±58 `.rpc()` langsung | Lanjut M4: lewat Edge Function per fitur (rencana `stack-rewrite-2026.md`) | Sesuai M4 |
| `CLAUDE.md` | Masih menyebut file `.js` dan React Router lama | Rapikan di M8 | P2 |
| Pembagian kerja sesi paralel | Bentrok kalau dua sesi mengubah file yang sama | Satu sesi per folder app; file bersama (`packages/shared`) satu pemilik per hari | Sudah berjalan |

---

## 7. Urutan kerja

**Status 26 Des 2026 (siang):**

- ✅ Helper `fetchAllRows` dipakai di Buku Potongan, Stok Opname, Benarkan Stok Massal, sinkron stok POS dan Laporan BEP POS (`refactor` #320; `master` #322 sudah di-merge).
- ✅ `get_buku_potongan` versi cepat diterapkan di production (6 detik → 0,16 detik, hasil dicek sama persis sebelum diterapkan; migrasi `20261226_get_buku_potongan_cepat.sql`).
- ✅ 14 index foreign key diterapkan di production (`20261226_index_foreign_key.sql`).
- ✅ Studio dipecah per halaman + thumbnail kecil (#317).
- ✅ POS bisa dibuka ulang tanpa sinyal: `public/sw.js` sekarang menyimpan halaman, skrip, css, font, dan potongan skrip (PDF) di HP; buka halaman pakai internet dulu (tunggu 4 detik), kalau gagal pakai simpanan. Dites di browser lokal mode offline: kasir tetap tampil dengan produk dari IndexedDB. Belum dites di HP kasir di pasar.
- ✅ `analytics_production` diukur ulang: 0,19 detik untuk semua tanggal. Angka lama (rata-rata 2 detik, paling lama 8 detik) kemungkinan dari versi fungsi sebelumnya atau saat database sedang sibuk. Tidak perlu ditulis ulang sekarang, cukup dipantau.

**P0 (secepatnya, karena bisa salah data atau gagal):**

1. Helper `fetchAllRows` + pakai di 6 tempat bagian 2.1 (refactor, lalu PR
   ke `master` setelah Denny setuju, karena POS dan Admin live juga kena).
2. Tulis ulang `get_buku_potongan` (sudah, 26 Des 2026). `analytics_production`
   cukup dipantau.

**P1 (minggu-minggu ini):**

3. Studio dipecah per halaman + gambar lewat `cldUrl`.
4. Hapus folder coverage dari repo.
5. `useAuth` cukup sekali menulis profil per login.
6. `refresh_product_badges` jangan dipanggil tiap buka halaman.
7. Index untuk 14 foreign key (setelah Denny setuju).
8. POS: cache file aplikasi di service worker, lalu pecah Laporan.
9. Uji pulihkan backup + daftar cek hari pasar.

**P2 (setelah itu / bersama M8):**

10. `zod/mini` untuk cek kecil di file awal.
11. Catalog tanpa Supabase lengkap.
12. Pisah library ke file sendiri untuk cache antar deploy.
13. Tabel ringkasan penjualan saat transaksi lewat ±10.000.
14. `staleTime` lebih lama untuk data yang jarang berubah.

---

## 8. Cara mengukur ulang

- Ukuran bundle: `npm run build:<app>` lalu lihat daftar file di output
  Vite. Untuk rincian isi:
  `npx vite build --sourcemap --outDir /tmp/x` lalu
  `npx source-map-explorer /tmp/x/assets/index-*.js`.
- Query paling berat: di SQL editor Supabase,
  `select calls, mean_exec_time, max_exec_time, query from pg_stat_statements order by total_exec_time desc limit 20;`
- Jumlah baris tabel besar:
  `select relname, n_live_tup from pg_stat_user_tables order by n_live_tup desc;`
- Saran Supabase: Dashboard › Advisors › Performance.

Perbarui tabel di dokumen ini setiap kali mengukur ulang, dengan tanggal.
