# Tes lokal dengan database contoh

Tujuan: menjalankan app (Admin, POS, Finance, Studio, Catalog) dengan
database Supabase **di komputer sendiri**, berisi data contoh, supaya fitur
bisa dicoba tanpa menyentuh data asli di production.

Dicoba pertama kali 26 Des 2026 di komputer sesi Claude: database jalan,
Edge Function jalan, dan alur Transfer di Admin (buat lalu setujui) lulus
di browser otomatis.

## Yang dibutuhkan

- Docker (Docker Desktop di komputer biasa).
- Node.js dan `npm ci` sudah dijalankan di repo.
- Program `psql` (PostgreSQL client).
- File struktur database (lihat langkah 1). File ini **tidak disimpan di
  repo** karena berisi aturan akses database, dan repo ini publik.

## Langkah

### 1. Siapkan file struktur database

Salinan terbaru disimpan di folder proyek (bukan repo), misalnya
`/mnt/project-files/tes-lokal/schema-2026-12-26.sql`.

Kalau struktur database sudah berubah, buat salinan baru:

1. Buka SQL editor Supabase production.
2. Jalankan isi `scripts/tes-lokal/snapshot-skema.sql` (hanya membaca).
3. Simpan isi kolom `ddl` sebagai file `.sql` di luar repo.

File migrasi di `supabase/migrations/` **tidak cukup** untuk membangun
database dari nol: beberapa tabel lama (mis. `products`) dibuat lewat
dashboard dan tidak punya file migrasi.

### 2. Jalankan database tes

```bash
SCHEMA_FILE=/path/ke/schema.sql ./scripts/tes-lokal/mulai.sh
```

Skrip ini:

- menyalakan Supabase lokal (Postgres, Auth, API, Storage, Realtime, Edge
  Function) di folder kerja `~/.deera-tes-lokal`,
- memasang struktur database dari `SCHEMA_FILE`,
- mengisi data contoh dari `scripts/tes-lokal/seed.sql` (70 produk,
  1.120 baris stok, 1.200 penjualan, 20 pelanggan, semuanya buatan),
- membuat akun tes `tester` dengan password `tes-lokal-123`,
- menjalankan semua Edge Function dari `supabase/functions/`.

Di akhir, skrip menampilkan perintah untuk menjalankan app.

### 3. Jalankan app

```bash
VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=<kunci dari langkah 2> npm run dev:admin
```

Login dengan `tester` / `tes-lokal-123`. Kunci `ANON_KEY` lokal adalah
kunci contoh bawaan Supabase CLI (bukan kunci production).

### 4. Tes otomatis di browser (opsional)

Contoh alur Transfer ada di `scripts/tes-lokal/e2e/transfer.mjs`
(Playwright). Di komputer yang sudah punya Playwright:

```bash
BASE_URL=http://127.0.0.1:5173 node scripts/tes-lokal/e2e/transfer.mjs
```

Alur lengkap antar app ada di `scripts/tes-lokal/e2e/alur-browser.mjs`:
batch produksi → hitung stok → harga jual → transfer ke Cideng → jual di POS →
retur → Tukar Tambah → keep lalu bayar → Laporan Keuangan → jahitan diterima →
kasbon dan upah jahit di Gajian. Tiap langkah mengecek angka stok di database.
Admin, POS dan Finance harus sudah jalan (bawaan port 5101, 5102, 5103):

```bash
ANON_KEY=<kunci lokal> ADMIN_URL=http://127.0.0.1:5101 POS_URL=http://127.0.0.1:5102 \
  FINANCE_URL=http://127.0.0.1:5103 node scripts/tes-lokal/e2e/alur-browser.mjs
```

Tambah `KUNCI=1` untuk ikut mengunci gajian (periode yang dikunci tidak bisa dibuka lagi
di database tes) dan `SHOTS_DIR=folder` untuk menyimpan gambar tiap langkah.

Di komputer sesi Claude, browser Playwright tidak bisa diunduh langsung,
jadi pakai image Docker resmi `mcr.microsoft.com/playwright` dengan
`--network host`.

Cek hasilnya di database:

```bash
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres \
  -c "select status from transfers"
```

### 5. Berhenti

```bash
cd ~/.deera-tes-lokal && npx supabase@2 stop
```

## Catatan untuk komputer sesi Claude

- Image Supabase diambil dari Docker Hub (`SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`),
  karena registry bawaannya diblokir.
- Edge Function butuh unduh library dari internet. Skrip otomatis
  meneruskan proxy komputer sesi ke container (`scripts/tes-lokal/proxy-forward.py`)
  kalau `HTTPS_PROXY` menunjuk ke `127.0.0.1`.
- Beberapa function yang memakai `esm.sh` atau `deno.land`, atau layanan
  luar (fal.ai, Cloudinary, notifikasi), tidak jalan di sini.

## Batasan

- Hak akses fungsi dan tabel di lokal lebih longgar dari production
  (semua bisa dipanggil user login). Tes izin akses tetap harus di
  production atau lewat audit RLS.
- Data contoh tidak mewakili semua kasus nyata. Untuk tes data besar,
  tambah baris di `seed.sql`.
- Upload gambar ke Cloudinary dan fitur AI Studio tidak dites di sini.
