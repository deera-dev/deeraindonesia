# Audit M5 — Finance (apps/finance)

> Dibuat 2026-12-12 oleh Sesi 2 (refactor paralel), sebelum porting kode,
> sesuai kewajiban "Audit & Optimasi DULU" di
> `docs/decisions/stack-rewrite-2026.md` §2. Semua temuan di bawah dibaca
> dari kode di branch `refactor`; database production TIDAK disentuh.
> Tidak ada yang dihapus atau diubah perilakunya tanpa persetujuan Denny.

## Status 2026-12-26 (ringkas)

- Semua temuan §2.1 sampai §2.3 sudah beres: penulisan multi-langkah
  lewat RPC atomik, kasbon lewat `finance-kasbon`, identitas dari
  `auth.uid()`. App Finance tidak lagi baca atau tulis tabel langsung dari
  browser; yang ada hanya Edge Function `finance-*` dan RPC atomik gajian.
- Stok masuk dari Finishing juga tercatat di Riwayat Perubahan Admin
  (`product_history`, aksi `stok-masuk-finishing`), migrasi
  `20261225_finishing_stok_riwayat.sql`, diterapkan 2026-12-25 (Denny setuju).
- Rencana UX Finance (`docs/product/ux-finance-plan.md`) selesai di kode:
  kerangka 5 menu + tombol Akun (#256), daftar 6 tim gajian (#259), stok
  Finishing lewat tombol (#262), Tambahan tersimpan otomatis (#264), istilah
  baru (#269), konfirmasi nonaktif karyawan + filter Petty Cash + potongan
  gaji di Kasbon (#273), Beranda "Perlu Tindakan" (#277), vendor CMT dari
  daftar Admin (#280), rapikan per halaman (#283, #284, #285).
- Semua `confirm()` sudah diganti dialog konfirmasi Aurum (#253), semua
  form memakai `Modal` Aurum, tombol memakai `Button` Aurum.
- Peringatan Biome Finance: 4 (semua `useExhaustiveDependencies` yang
  disengaja). Test 1254 lulus. Test masih `.jsx` sampai M8 (keputusan Denny
  "1C").
- Belum: dicoba Denny di HP dan komputer (tema terang dan gelap); label
  `stok-masuk-finishing` di `ACTION_META` Admin (area sesi Admin).

## 1. Ukuran & kondisi awal

- 82 file sumber `.js/.jsx` (±9.000 baris), 79 file test, 1143 test hijau.
- 7 fitur: `auth`, `dashboard`, `karyawan`, `gajian` (terbesar: `api.js` 713
  baris, `utils.js` 723 baris, 20+ komponen), `kasbon`, `pettycash`,
  `pengaturan`. Tidak ada fitur `kas` walau tabel `kas` ada di DB.
- Routing `react-router-dom` v7, Tailwind `skin-*`, belum Aurum.
- Dependency Inversion sudah rapi: tidak ada komponen yang import
  `supabase`, `api.js`, `queries.js` atau `store.js` langsung.
- Akses DB: ±96 `.from()` + 2 `.rpc()` langsung dari browser, 0 Edge Function.

## 2. Temuan

### 2.1 Penulisan multi-langkah yang tidak atomik (risiko data uang/stok)

Semua ini jalan sebagai beberapa request terpisah dari browser. Kalau satu
langkah gagal di tengah (sinyal putus, tab ditutup), data setengah jadi.

| Fungsi (`features/…`) | Langkah | Akibat kalau putus di tengah |
|---|---|---|
| `gajian/api.applyFinishingStockIntake` | per baris: `increment_stok_gudang` → update `jahit_cards`/`cmt_jahit_kirim` → insert `stok_masuk_log` | Stok gudang sudah bertambah tapi log/kartu belum. Kalau diulang, stok bisa dobel. **Paling berisiko.** |
| `gajian/api.saveJahit` + `syncScannedJahitCards` | simpan `gaji_jahit` → update `jahit_cards` | Error sinkron kartu cuma `console.warn`; kartu bisa tidak ditandai `done` dan ke-scan dobel di periode lain. |
| `gajian/api.deleteJahit` | lepas kartu → hapus `gaji_jahit` | Kartu terlepas tapi baris gaji masih ada. |
| `gajian/api.deleteGajianPeriode` | hapus 7 tabel satu per satu (error diabaikan) → hapus header | Sebenarnya tidak perlu: FK `ON DELETE CASCADE` sudah menghapus anak. Loop juga menyebut tabel `gaji_qa` yang di kode lain sudah jadi `gaji_qc`. |
| `gajian/api.syncPendingCmtIntoGajian` | insert `gaji_cmt` → tandai `cmt_jahit_kirim` / `cmt_setoran_full` | Setoran CMT bisa terhitung dua kali di periode lain. |
| `gajian/api.syncJahitCardsFromGajian` | update kartu satu per satu dalam loop | Sebagian kartu `done`, sebagian belum. |
| Finalisasi gajian + potong kasbon | `finalizeGajian` lalu `applyKasbonDeductionFromGajian` per kasbon (dari komponen) | Gajian final tapi sebagian kasbon belum terpotong. |

Usulan: satu RPC Postgres per alur (pola yang sama dengan Admin M4, mis.
`save_stok_opname`, `create_pengiriman`), lalu dibungkus Edge Function.
**Belum dikerjakan**: RPC baru perlu di-apply ke DB, dan aturan saat ini
adalah tidak mengubah DB production sampai backup (PR #138) jalan. File
migrasi bisa disiapkan dulu kalau Denny setuju.

🟡 **RPC gajian aktif di DB produksi, client dipindah** (diterapkan
2026-12-20 setelah Denny setuju dan backup terbaru berhasil; isi 8 fungsi di
produksi dicek sama persis dengan file repo): `supabase/migrations/20261219_gajian_atomic_rpc.sql`
berisi `create_gajian_periode`, `delete_gajian_periode`, `save_gaji_jahit`,
`delete_gaji_jahit`, `sync_pending_cmt_into_gajian`, `finalize_gajian`
(total dihitung di server, potong kasbon + catat petty cash dalam satu
transaksi, ditolak kalau periode sudah final). Dites di Postgres 16 lokal:
5 sinkron CMT bersamaan → 1 baris, 4 finalisasi bersamaan → hanya 1 yang
lolos (kasbon tidak terpotong dobel). Tambahan: `sync_jahit_cards_from_gajian`
(port `buildJahitCardSync`, hasilnya dicek sama dengan versi JS, dan sekarang
ikut jalan di dalam `finalize_gajian`) dan `apply_finishing_stock_intake`
(stok masuk + log dalam satu transaksi, identitas dari `auth.uid()` bukan
dari browser, memakai RPC live `increment_stok_gudang` yang belum ada file
migrasinya di repo). `gajian/api.ts` sekarang memanggil RPC ini untuk buat
dan hapus periode, simpan dan hapus gaji jahit, tambah setoran CMT, stok
masuk finishing, dan finalisasi (yang sekaligus potong kasbon, isi petty
cash, dan sinkron kartu Jahit). `applyKasbonDeductionFromGajian` dan
`buildJahitCardSync`/`buildJahitContributionsByKode` sudah tidak dipanggil.

### 2.2 Read-modify-write di sisi browser (rawan tabrakan)

`kasbon/api` (tambah kasbon, bayar cicilan, edit riwayat, potong dari
gajian) membaca `jumlah`/`sisa`/`cicilan` dari cache browser lalu menulis
nilai baru. Kalau dua orang (atau dua tab) mengubah kasbon yang sama
bersamaan, salah satu perubahan hilang. `createOrAccumulateKasbon` juga
mencari kasbon "belum" dari daftar di cache, bukan dari DB. Usulan: RPC
`kasbon_*` yang menghitung `sisa` di SQL dengan `UPDATE … RETURNING`.

🟡 **RPC sudah aktif di DB produksi, client belum pindah** (Denny setuju
2026-12-19, diterapkan setelah cek backup terbaru berhasil):
`supabase/migrations/20261219_kasbon_atomic_rpc.sql` berisi `add_kasbon`,
`pay_kasbon` (dipakai juga untuk potong dari gajian), `update_kasbon_jumlah`,
`update_kasbon_riwayat`. Tiap fungsi mengunci baris (atau karyawan, untuk
tambah kasbon) sebelum membaca saldo. Sudah dites di Postgres 16 lokal,
termasuk 10 tambah kasbon bersamaan (hasil 1 baris, total benar) dan 5 bayar
bersamaan (tidak ada yang hilang). Di produksi: 4 fungsi ada, `anon` tidak
bisa execute, `authenticated` bisa, pesan error keluar benar.
Edge Function `supabase/functions/finance-kasbon` (aksi `list`, `add`,
`pay`, `update-jumlah`, `update-riwayat`, `remove`) sudah di-deploy
(2026-12-19, `verify_jwt` aktif). Halaman Kasbon (`kasbon/api.ts`: daftar,
tambah, bayar cicilan, ubah jumlah, ubah riwayat, hapus) sekarang lewat
Edge Function ini (helper `shared/lib/edgeFunction.ts`). Potong kasbon dari
gajian (`applyKasbonDeductionFromGajian`, `getKasbonBelumLunasByKaryawanIds`)
masih langsung ke tabel sampai gajian pindah ke `finalize_gajian`.

### 2.3 Identitas dari browser

`applyFinishingStockIntake` menulis `created_by`/`created_by_name` dari
`useAuth()` di browser (bisa dipalsukan). Pola Admin M4: identitas diambil
dari `auth.uid()` di RPC.

### 2.4 Tanggal memakai `toISOString()` (bug zona waktu)

✅ Sudah beres (PR #151 di master, ikut ke refactor lewat sync). Tanggal
kasbon, cicilan, petty cash, potongan kasbon di gajian, filter bulan dan
dashboard memakai `localDateStr()`. Sisa `toISOString()` di
`gajian/api.ts` dan `pengaturan/api.ts` hanya untuk cap waktu
`updated_at`/`created_at` (waktu UTC lengkap), jadi memang benar.

### 2.5 Tabel tanpa file migrasi di repo

✅ Dulu tabel `finance_config`, `pettycash`, `gaji_qc` (dengan `nama_produk`,
`kode_produk`), kolom `gajian_minggu.kasbon_deductions`/`total_qc`/
`manual_overrides`, `kasbon.tambahan`, cek `karyawan.tim` yang memuat `qc`,
dan indeks `idx_kasbon_karyawan_status` hanya ada di produksi (sebagian di
`supabase/_archive/`, `gaji_qc.kode_produk` tidak ada di file mana pun).
Sekarang semuanya ada di `supabase/migrations/20261219_finance_schema_snapshot.sql`,
ditulis dari skema produksi (dibaca 2026-12-19, tidak mengubah DB). Semua
perintahnya `if not exists`/bersyarat, jadi tidak mengubah apa pun di
produksi. Dites di Postgres 16 lokal: setelah `20260528_finance.sql` + file
ini, jumlah kolom keenam tabel sama dengan produksi, dan file ini aman
dijalankan dua kali. File ini belum diterapkan ke DB (tidak perlu).

### 2.6 Lain-lain

- ✅ (2026-12-21) `tailwind.config.js` Finance hanya memindai file `.js/.jsx`.
  Sejak komponen pindah ke `.tsx`, sebagian besar kelas Tailwind (grid,
  jarak, tracking, dll.) tidak ikut terbuat di build `refactor`, jadi
  tampilan Finance di branch ini berantakan (CSS 13,6 KB, seharusnya ±33 KB).
  Sekarang memindai `.ts/.tsx` juga. `apps/pos/tailwind.config.js` punya pola
  yang sama, tapi POS masih `.jsx` jadi belum kena.

- ✅ `pengaturan/api.fetchFinanceConfig` dulu mengabaikan error dan diam-diam
  memakai tarif default. Sekarang (Denny setuju 2026-12-19) gagal baca tarif
  memunculkan pesan "Tarif gaji belum terbaca" + tombol Coba Lagi di halaman
  Detail Gajian, dan halaman Pengaturan tidak menampilkan form (supaya tarif
  default tidak tersimpan menimpa tarif asli).
- ✅ `createGajianPeriode` cek-dulu-baru-insert; aman karena ada `UNIQUE
  (tanggal_sabtu)`. Kalau dua orang membuat periode yang sama bersamaan,
  pesan dari constraint sekarang juga "Periode dengan tanggal Sabtu ini
  sudah ada."
- Tabel `kas` ada di DB tapi tidak dipakai Finance (fitur `kas` di
  `CLAUDE.md` §4/§8 sudah tidak ada di kode). Perlu konfirmasi: dipakai
  app lain atau mati?
- Coverage vitest Finance dulu hanya menghitung `.js/.jsx`; sudah diubah
  supaya `.ts/.tsx` ikut terhitung (hasil: statements 89,9%, branches
  82,3%, functions 87,7%, lines 92,9%, semua di atas ambang).

## 3. Urutan kerja M5 yang diusulkan

1. ✅ Fondasi TS (`tsconfig.json`, `typecheck`) + lapisan data
   `pengaturan`, `karyawan`, `pettycash`, `kasbon`, `dashboard/hooks`,
   `shared/lib/format` ke TS. Perilaku sama persis, test tidak diubah.
2. ✅ Lapisan data `gajian` (`api`, `queries`, `hooks`, `utils`, `store`) ke TS.
3. ✅ Komponen per fitur ke `.tsx`, `App.tsx`, `main.tsx`, barrel `index.ts`.
   Sisa `.js/.jsx` di `apps/finance/src` hanya file test (sama seperti
   Catalog dan Studio, yang test-nya juga masih `.jsx`).
4. ✅ TanStack Router (ganti `react-router-dom`), pola sama dengan Catalog:
   `src/router.tsx` + `RouterProvider`. URL dan halaman tidak berubah.
5. ✅ `confirm()` diganti dialog Aurum (#253), RPC atomik §2.1–2.3 aktif
   di produksi (Denny setuju, backup dicek).
6. 🟡 Aurum (Denny setuju 2026-12-19, setelah semua halaman pindah ke Edge
   Function/RPC). Tailwind Finance sekarang memakai warna `aurum-*` dan font
   `font-display`/`font-body` (Fraunces/Manrope dari Google Fonts), sama
   dengan Catalog. Kelas lama digabung ke token Aurum terdekat, tanpa token
   baru: `skin-page`→`aurum-bg`; `skin-card`/`skin-input`→`aurum-surface`;
   `skin-raised`/`skin-header`→`aurum-surface-raised`;
   `skin-bdr`/`skin-bdr-lt`→`aurum-border`; `skin-text`/`skin-text2`→
   `aurum-text`; `skin-text3`→`aurum-text-muted`; `skin-text4`→
   `aurum-text-muted/70`; `skin-accent`/`skin-accent-text`/`skin-bdr-gold`→
   `aurum-accent`; `skin-gold`→`aurum-accent-soft`; merah/hijau/kuning →
   `aurum-danger`/`aurum-success`/`aurum-warning` (varian `dark:` dibuang
   karena token sudah ikut tema). `font-editorial`→`font-body`,
   `font-headline`→`font-display`, `font-numeric` (Hantepy Qablema) →
   `font-body tabular-nums`. Tombol aksen/hapus memakai `aurum-on-accent`
   (dulu `text-black`/`text-white`, kontrasnya tidak cocok dengan indigo).
   Kartu PNG yang dibagikan (`GajianShareCard`, `PettycashShareCard`) sengaja
   tetap warna lama karena itu dokumen gambar. Komponen `components/aurum/*`
   (AppShell, PageHeader, Button, Modal, ConfirmDialog, Tabs, StatusBadge)
   sudah dipakai di semua halaman (rencana UX, §Status di atas). Tema
   bawaan masih ikut setelan HP (`packages/shared/features/theme`).
7. 🟡 Edge Function pertama: `supabase/functions/finance-config` (baca dan
   simpan tarif di halaman Pengaturan, aksi `list` dan `save`, cek isi tarif
   di server). File dan test sudah ada, **belum di-deploy**. Halaman
   Pengaturan masih baca langsung ke tabel sampai function ini di-deploy dan
   dites dari browser asli, baru `pengaturan/api.ts` dipindah.
   `supabase/functions/finance-pettycash` (aksi `list`, `save`, `remove`,
   cek tanggal/jenis/kategori/jumlah di server) juga sudah ada, belum
   di-deploy, sama seperti di atas.
   `supabase/functions/finance-karyawan` (aksi `list`, `save`, `set-aktif`)
   juga sudah ada. Ketiganya sudah di-deploy (2026-12-19, Denny setuju).
   Halaman Petty Cash (`pettycash/api.ts`) sudah lewat `finance-pettycash`,
   data karyawan (`karyawan/api.ts`, juga dipakai form gajian) lewat
   `finance-karyawan`, dan tarif (`pengaturan/api.ts`, juga dibaca hitungan
   gajian) lewat `finance-config`.
   `supabase/functions/finance-gajian` (Denny pilih 2026-12-24): simpan dan
   hapus gaji tim Potong, QC, Kreatif, CMT dan Finishing (aksi `save-team`,
   `remove-team`, kolom dicek per tim di server), simpan tambahan/petty
   cash/potongan kasbon periode (`save-request`), dan isi jumlah kancing
   Template HPP dari Finishing (`sync-kancing-hpp`). Gaji Jahit, buat/hapus
   periode dan finalisasi sudah lewat RPC. Sudah di-deploy 2026-12-24 (Denny
   setuju, backup 24 Des 06.36 WIB berhasil); belum dites dari browser asli.
   Bacaan data gajian juga dipindah ke `finance-gajian` (aksi
   `list-periode`, `get-periode`, `team-rows`, `rincian-rows`,
   `get-finishing`, `totals`, `karyawan-ids`, `jahit-card`,
   `reconciliation-data`, `stok-masuk-log`, `intake-data`, `intake-logged`,
   `pending-cmt`, `lookup`); hitungannya tetap di browser seperti sebelumnya.
   `gajian/api.ts` sekarang tidak membaca atau menulis tabel langsung; yang
   tersisa hanya RPC atomik. Satu perubahan perilaku: total gaji dulu
   diam-diam jadi 0 kalau gagal dibaca, sekarang menampilkan pesan error.
   Aksi baca ini sudah di-deploy 2026-12-24 (Denny setuju); belum dites dari
   browser asli.
   Bacaan terakhir yang masih langsung dari browser (kasbon belum lunas per
   karyawan, dipakai tab gajian) dipindah ke `finance-kasbon` aksi
   `list-belum-lunas`. Setelah ini app Finance hanya memanggil Edge Function
   dan RPC atomik gajian. Sudah di-deploy 2026-12-25 (Denny setuju).

## 4. Cek 7 Prinsip UX (Finance, per 2026-12-12)

Dicek dari kode, belum dicoba langsung oleh kasir/staff.

- **Umpan balik (prinsip 4)**: ✅ sudah diganti dialog Aurum yang menyebut
  apa yang dihapus (#253). Catatan asal: 11 tombol hapus/finalisasi memakai
  `confirm()` bawaan browser (`KasbonPage`, `PettycashPage`,
  `PengaturanPage`, `GajianListPage`, `TabPotong`, `TabJahit`, `TabQC`,
  `TabCmt`, `TabKreatif`, `TabFinishing`, `TabRingkasan`). `CLAUDE.md` §13
  melarang ini karena di PWA dialognya bisa tidak muncul atau terlihat
  asing. Pesan `"Hapus?"` di 5 tab gajian juga tidak menyebut apa yang
  dihapus. Usulan: satu modal konfirmasi (Aurum `Modal` + `Button`
  `danger`) yang menyebut nama barisnya.
- **Copywriting (prinsip 7)**: ✅ pesan error lewat `shared/lib/errors.ts`
  `errorText` (koneksi, sesi habis, izin, data dobel, waktu habis), istilah
  sesuai daftar pedoman §6.1 (#269). Catatan asal: 20 pesan error menampilkan pesan teknis
  mentah (`"Gagal: " + err.message`), jadi staff bisa melihat teks bahasa
  Inggris dari Supabase. Usulan: terjemahkan error umum (koneksi putus,
  data dobel, tidak punya akses) jadi kalimat yang bilang apa yang harus
  dilakukan.
- **Navigasi (prinsip 3)**: sudah konsisten, `FinanceBottomNav` (HP) dan
  `FinanceSidebar` (desktop) memakai daftar menu yang sama.
- **Aksesibilitas (prinsip 6)**: 🟡 warna sudah memakai token Aurum yang
  sudah dicek kontrasnya (§3 poin 6). Belum dicek dengan keyboard atau
  pembaca layar.
- **Kecepatan (prinsip 5)**: 🟡 halaman sekarang dimuat per halaman
  (`lazyRouteComponent`, pola sama dengan Admin). File JS awal turun dari
  928 KB (272 KB gzip) jadi 599 KB (178 KB gzip). Masih di atas batas
  peringatan 500 KB karena berisi React, Supabase, Router dan Query; belum
  ada app lain yang memecah library ini.
