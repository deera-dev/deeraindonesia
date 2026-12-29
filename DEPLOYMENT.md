# DEPLOYMENT.md — Panduan Deploy & Operasional

# Deera Indonesia

---

## 1. Stack Deployment

```
Hosting    : Vercel (1 project per app; Catalog, Admin, POS, Finance punya vercel.json)
Database   : Supabase (1 project, shared semua app)
CDN Gambar : Cloudinary
```

---

## 2. Setup Vercel

### Langkah per App

1. Buka https://vercel.com → New Project
2. Import repository `deeraindonesia` dari GitHub
3. **Root Directory:** sesuaikan per app:
   - Catalog: `apps/catalog`
   - Admin: `apps/admin`
   - POS: `apps/pos`
   - Finance: `apps/finance`
   - Studio: `apps/studio` (belum ada `vercel.json` di repo)
4. **Framework Preset:** Vite
5. **Build Command:** `npm run build`
6. **Output Directory:** `dist`
7. Set **Environment Variables** (lihat bagian 3)
8. Deploy

### Domain Custom

- Catalog: `catalog.deera.id` (atau domain sesuai preferensi)
- Admin: `admin.deera.id`
- POS: `pos.deera.id`
- Finance: `finance.deera.id`

---

## 3. Environment Variables

Set di Vercel → Project Settings → Environment Variables.

### Semua App

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Admin + POS (untuk upload gambar)

```env
VITE_CLOUDINARY_CLOUD_NAME=nama-cloud-kalian
VITE_CLOUDINARY_UPLOAD_PRESET=nama-preset-unsigned
```

> **Cara dapat nilai ini:**
>
> - Supabase: Dashboard → Settings → API
> - Cloudinary: Dashboard → Settings → Upload Presets (buat "Unsigned" preset baru)

---

## 4. Cloudinary Setup

1. Daftar di cloudinary.com (free tier cukup untuk awal)
2. Dashboard → Settings → Upload Presets
3. Klik "Add upload preset"
4. Set **Signing Mode** = Unsigned
5. (Opsional) Set folder default, transformasi default
6. Salin Preset Name → pakai di `VITE_CLOUDINARY_UPLOAD_PRESET`
7. Salin Cloud Name dari dashboard → pakai di `VITE_CLOUDINARY_CLOUD_NAME`

---

## 5. Supabase Setup

### Project Baru

1. Buka app.supabase.com → New Project
2. Pilih region terdekat (Singapore/ap-southeast-1)
3. Set database password (simpan di tempat aman)
4. Setelah project siap → ikuti urutan migration di `DATABASE.md`

### Auth Settings

1. Authentication → Providers → Email: Enable
2. Authentication → Settings:
   - Site URL: set ke domain utama
   - Redirect URLs: tambahkan semua domain app
3. Buat user pertama: Authentication → Users → Invite

### API Keys

- Settings → API → Project URL → `VITE_SUPABASE_URL`
- Settings → API → anon/public key → `VITE_SUPABASE_ANON_KEY`

---

## 6. Deploy Ulang Setelah Update Kode

```bash
# Push ke GitHub → Vercel otomatis deploy

# Atau manual via Vercel CLI:
vercel --cwd apps/catalog
vercel --cwd apps/admin
vercel --cwd apps/pos
```

Vercel sudah dikonfigurasi untuk auto-deploy dari branch `master`.

### Hemat kuota build Vercel

Paket Hobby membatasi 100 deployment per hari, dan deployment yang dibatalkan oleh
`ignoreCommand` bisa tetap tercatat. Karena itu tiap `apps/*/vercel.json` memakai
`git.deploymentEnabled: { "**": false, "master": true }`: push ke branch selain `master`
(termasuk `refactor`, `claude/*`, `ccr-*`) sama sekali tidak membuat deployment. Vercel membaca
aturan ini dari branch yang di-push, jadi aturannya harus ada di `master` dan `refactor`.
Preview manual tetap bisa lewat `vercel --cwd apps/<app>`.

Selain itu tiap `apps/*/vercel.json` memakai `ignoreCommand: bash ../../scripts/vercel-ignore.sh`:

- **Preview (branch selain production) dilewati** — lapisan cadangan; penanda `[preview]` di
  pesan commit tidak berlaku lagi karena preview sudah dimatikan oleh `git.deploymentEnabled`.
  Pengecualian: branch `refactor` (versi `-dev`, lihat di bawah) tetap build kalau app itu berubah
  sejak deploy `refactor` terakhir, atau kalau belum pernah ada deploy `refactor`.
- **Production** hanya build app yang benar-benar berubah sejak deploy production terakhir
  (`VERCEL_GIT_PREVIOUS_SHA`; fallback `HEAD^`): folder app itu, `packages/shared`, atau
  `package-lock.json`. Perubahan test (`*.test.js(x)`, `test/`) dan `.md` tidak memicu build.
- Pesan commit dengan `[skip deploy]` melewati deploy production sama sekali.
- Kumpulkan beberapa perubahan dalam satu PR lalu merge sekali, jangan push langsung ke
  production berkali-kali — satu merge = maksimal satu build per app.

### Versi refactor di subdomain `-dev`

Isi branch `refactor` bisa dicoba di alamat terpisah, tanpa mengganggu app live dari `master`:

| App     | Alamat dev               | Project Vercel     |
| ------- | ------------------------ | ------------------ |
| Admin   | admin-dev.deera.id       | deera-admin        |
| POS     | pos-dev.deera.id         | deera-pos          |
| Finance | finance-dev.deera.id     | deera-finance      |
| Catalog | catalog-dev.deera.id     | deera-catalog      |
| Studio  | ai-dev.deera.id          | deera-studio-dev   |

- Domain ini dipasang di project Vercel dengan **git branch `refactor`**, jadi selalu menunjuk ke
  deploy `refactor` terbaru.
- Push ke `refactor` **tidak** deploy otomatis (preview Vercel dimatikan supaya kuota 100
  deploy/hari aman). Deploy `-dev` dijalankan manual lewat API/dashboard Vercel
  ("Create Deployment" → branch `refactor`) untuk tiap app; `vercel-ignore.sh` melewati app yang
  tidak berubah.
- Versi `-dev` memakai **database production yang sama**: simpan/hapus mengubah data asli.
- DNS `deera.id` dikelola di Cloudflare; tiap subdomain `-dev` punya record `CNAME` ke
  `cname.vercel-dns.com` (DNS only).

### Memindahkan Studio live (ai.deera.id) ke monorepo

Sampai refactor digabung ke `master`, `ai.deera.id` masih dilayani project Vercel `deerastudio`
dari repo lama. Folder `apps/studio` baru ada di `master` setelah penggabungan itu, jadi
pemindahan dilakukan pada hari yang sama dengan go-live refactor:

1. Buat project Vercel baru `deera-studio` dari repo `deeraindonesia`: Root Directory
   `apps/studio`, framework Vite, production branch `master`, Node 24.x. Install command diambil
   dari `apps/studio/vercel.json`.
2. Matikan preview deployment di project itu (Settings → Git), sama seperti app lain, supaya
   kuota 100 deploy/hari aman.
3. Isi env (Production + Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
   `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` (nilainya sama dengan app lain).
   Kunci server lama (`SUPABASE_SERVICE_ROLE_KEY`, `FAL_KEY`, `FAL_ADMIN_KEY`, `CLOUDINARY_API_*`,
   `R2_*`) tidak perlu di Vercel karena Studio baru memanggil Edge Function Supabase.
4. Deploy `master`, buka URL `*.vercel.app` project itu, coba login dan satu alur Generate.
5. Pindahkan domain: hapus `ai.deera.id` dari project `deerastudio`, tambahkan ke `deera-studio`.
   DNS tidak berubah (CNAME tetap ke Vercel).
6. Kalau ada masalah, kembalikan domain ke project `deerastudio` (deploy lamanya masih ada).
   Setelah beberapa hari aman, project `deerastudio` dan repo lama boleh dihapus.

---

## 7. Update Database (Migration)

Saat ada perubahan schema:

1. Buat file SQL baru di `supabase/migrations/` dengan nama `YYYYMMDD_nama-fitur.sql`
2. Jalankan di Supabase Dashboard → SQL Editor → Run
3. Commit file SQL ke repository (sebagai dokumentasi)

> Tidak ada automated migration runner. Semua dijalankan manual.

### Menghapus nama produk

Produk cuma dikenali dari kode. Kolom nama masih ada di database selama app live (`master`)
masih membacanya. Urutannya:

1. `supabase/after-go-live/check-product-name.sql` (hanya membaca). Kalau ada baris `BEDA dengan repo`,
   `TIDAK ADA` atau `PERLU DICEK`, berhenti dan samakan dulu.
   Isi production dibaca 29 Des 2026: `analytics_production` di sana versi cepat
   (`20261229_analytics_production_from_live.sql`), dan `drop-product-name.sql` dibuat dari versi itu.
2. `supabase/migrations/20261231_save_without_product_name.sql`, sebelum deploy edge function
   `admin-cmt`, `admin-produksi` dan `produk-crud`. Aman untuk app live.
3. Deploy edge function: `products`, `admin-stok`, `pos-foto`, `finance-gajian`, `admin-cmt`,
   `admin-produksi`, `produk-crud`, `studio-data`, `studio-ai-text`, `studio-publish`.
4. Setelah semua app live memakai versi `refactor` dan semua HP sudah pindah versi:
   `supabase/after-go-live/drop-product-name.sql`. Nama disalin dulu ke skema `deera_backup`.
   Pengembaliannya `undo-drop-product-name.sql`.

`fill-bahan-from-name.sql` opsional: memindahkan nama lama ke `bahan` untuk produk yang bahannya
kosong. Harus dijalankan sebelum langkah 4.

---

## 8. Environment per Branch (Opsional)

Untuk development yang aman, bisa buat 2 Supabase project:

- `deera-production` → untuk production
- `deera-staging` → untuk testing

Dan di Vercel, set environment berbeda untuk Preview vs Production.

---

## 9. Monitoring & Troubleshooting

### Cek Status

- Supabase: https://status.supabase.com
- Vercel: https://www.vercel-status.com

### Log

- Vercel: Project → Functions → Logs (untuk serverless, jika ada)
- Supabase: Dashboard → Logs → API logs, Database logs

### Issue Umum

| Masalah                        | Penyebab                     | Solusi                                                 |
| ------------------------------ | ---------------------------- | ------------------------------------------------------ |
| POS stok tidak update          | Realtime tidak dikonfigurasi | Jalankan SQL di CLAUDE.md §12 (Realtime `stok_warna`)   |
| Upload gambar gagal            | Cloudinary env tidak di-set  | Cek `VITE_CLOUDINARY_*` di Vercel                      |
| Login gagal di admin           | Supabase URL/key salah       | Cek `VITE_SUPABASE_*` di Vercel                        |
| Produk tidak muncul di catalog | Produk tidak punya foto      | Tambah foto via admin                                  |
| POS offline tidak sync         | Transaksi pending stuck      | Tap ↻ Sync di header POS                               |
| Hapus riwayat gagal            | RLS DELETE policy belum ada  | Jalankan migration realtime-and-history                |

---

## 10. Backup Data

Backup harian lewat GitHub Actions (setup secret dan cara restore): lihat
[`docs/operations/backup-database.md`](docs/operations/backup-database.md).

### Manual Backup Database

1. Supabase Dashboard → Database → Backups
2. Download backup terbaru
3. Simpan di Google Drive / penyimpanan aman

### Export Data Penting

```sql
-- Export semua transaksi sebagai CSV:
COPY (SELECT * FROM sales ORDER BY date DESC) TO STDOUT WITH CSV HEADER;

-- Export stok saat ini:
COPY (SELECT * FROM stok_warna ORDER BY kode, size, warna) TO STDOUT WITH CSV HEADER;

-- Export produk:
COPY (SELECT kode, nama, bahan, hpp FROM products ORDER BY kode) TO STDOUT WITH CSV HEADER;
```

---

## 11. Kontak & Akses

| Resource   | URL / Info                                  |
| ---------- | ------------------------------------------- |
| Supabase   | app.supabase.com (login dengan akun owner)  |
| Vercel     | vercel.com (login dengan akun GitHub owner) |
| Cloudinary | cloudinary.com (login dengan akun owner)    |
| GitHub     | repository deeraindonesia                   |
| WA Toko    | +62811947254                                |
