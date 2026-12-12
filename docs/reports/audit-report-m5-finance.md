# Audit M5 — Finance (apps/finance)

> Dibuat 2026-12-12 oleh Sesi 2 (refactor paralel), sebelum porting kode,
> sesuai kewajiban "Audit & Optimasi DULU" di
> `docs/decisions/stack-rewrite-2026.md` §2. Semua temuan di bawah dibaca
> dari kode di branch `refactor`; database production TIDAK disentuh.
> Tidak ada yang dihapus atau diubah perilakunya tanpa persetujuan Denny.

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

### 2.2 Read-modify-write di sisi browser (rawan tabrakan)

`kasbon/api` (tambah kasbon, bayar cicilan, edit riwayat, potong dari
gajian) membaca `jumlah`/`sisa`/`cicilan` dari cache browser lalu menulis
nilai baru. Kalau dua orang (atau dua tab) mengubah kasbon yang sama
bersamaan, salah satu perubahan hilang. `createOrAccumulateKasbon` juga
mencari kasbon "belum" dari daftar di cache, bukan dari DB. Usulan: RPC
`kasbon_*` yang menghitung `sisa` di SQL dengan `UPDATE … RETURNING`.

### 2.3 Identitas dari browser

`applyFinishingStockIntake` menulis `created_by`/`created_by_name` dari
`useAuth()` di browser (bisa dipalsukan). Pola Admin M4: identitas diambil
dari `auth.uid()` di RPC.

### 2.4 Tanggal memakai `toISOString()` (bug zona waktu)

`CLAUDE.md` §13 melarang ini. Di WIB (UTC+7), antara jam 00.00–06.59
`new Date().toISOString().slice(0, 10)` menghasilkan tanggal **kemarin**.
Titiknya: `shared/lib/format.ts` (`getSabtu`, `getSenin`),
`PettycashForm`, `KasbonForm`, `CicilanModal`, `PettycashPage` (filter
bulan), `dashboard/hooks.ts` (bulan ini), `gajian/hooks.js` (tanggal
potongan kasbon). Dampak nyata: kasbon/pettycash yang dicatat dini hari
dapat tanggal kemarin; di tanggal 1 jam < 07.00 dashboard menghitung bulan
lalu. **Perbaikan mengubah perilaku yang terlihat**, jadi menunggu
persetujuan Denny (perbaikannya kecil: pakai `localDateStr()`).

### 2.5 Tabel tanpa file migrasi di repo

Tabel `finance_config`, `pettycash` dan kolom
`gajian_minggu.kasbon_deductions`, `kasbon.tambahan` hanya ada di
`supabase/_archive/` (bukan `supabase/migrations/`). Tabel `gaji_qc` tidak
ada di file mana pun (migrasi awal membuat `gaji_qa`). Sama seperti tabel `ai_*` (§6 #17 dokumen status): kalau DB perlu
dibangun ulang dari repo, tabel-tabel ini hilang. Usulan: tulis migrasi
"snapshot" dari skema live (baca saja, tidak mengubah DB).

### 2.6 Lain-lain

- `pengaturan/api.fetchFinanceConfig` mengabaikan error: kalau gagal baca,
  diam-diam memakai tarif default. Untuk hitungan gaji ini lebih baik
  ditampilkan sebagai error.
- `createGajianPeriode` cek-dulu-baru-insert; aman karena ada `UNIQUE
  (tanggal_sabtu)`, tapi pesan error dari constraint belum diterjemahkan.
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
2. Lapisan data `gajian` (`api`, `queries`, `hooks`, `utils`, `store`) ke TS.
3. Komponen per fitur ke `.tsx` (kecil dulu: auth, dashboard, karyawan,
   pettycash, kasbon, pengaturan, lalu gajian), `App.tsx`, `main.tsx`.
4. Butuh persetujuan Denny: perbaikan tanggal (§2.4), RPC atomik (§2.1–2.3,
   setelah backup jalan), migrasi snapshot (§2.5).
5. Setelah semua TS: test ke TS, TanStack Router, Aurum, Edge Function
   (mengikuti urutan yang sama dengan Admin).
