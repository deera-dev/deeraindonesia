# Backup Database Harian

Supabase versi gratis tidak menyimpan backup. Workflow
[`.github/workflows/db-backup.yml`](../../.github/workflows/db-backup.yml)
membuat backup sendiri setiap malam jam 02:00 WIB (bisa juga dijalankan
manual), lalu menyimpannya di GitHub selama 30 hari.

## Isi backup

Tiga file hasil `supabase db dump` (cara yang dianjurkan Supabase untuk
paket gratis):

- `roles.sql` — role database
- `schema.sql` — tabel, view, fungsi, RLS, trigger
- `data.sql` — isi semua tabel, termasuk `auth.users`

Ketiganya dikompres jadi satu `.tar.gz` lalu **dienkripsi** (GPG, AES-256)
jadi `deera-db-<tanggal>.tar.gz.gpg`. Enkripsi wajib karena repo ini
**publik**: artifact di repo publik bisa diunduh orang lain. Tanpa kata
sandi backup, file itu tidak bisa dibuka.

Yang TIDAK ikut: file di Supabase Storage (hanya datanya di tabel),
gambar Cloudinary, Edge Functions (kodenya ada di repo), pengaturan Auth
dan API key.

## Setup (sekali saja)

1. **Ambil connection string.** Di dashboard Supabase, buka project →
   tombol **Connect** → pilih **Session pooler** → salin URI-nya. Ganti
   `[YOUR-PASSWORD]` dengan password database (kalau lupa, reset di
   **Project Settings → Database**). Pakai Session pooler, bukan
   "Direct connection", karena server GitHub tidak bisa memakai alamat
   IPv6 dari Direct connection.
2. **Buat kata sandi backup.** Kata sandi acak yang panjang (minimal 32
   karakter), misalnya dari pengelola kata sandi. **Simpan di pengelola
   kata sandi.** Kalau hilang, semua backup tidak bisa dibuka.
3. **Simpan keduanya di GitHub.** Repo → **Settings → Secrets and
   variables → Actions → New repository secret**:
   - `SUPABASE_DB_URL` = connection string dari langkah 1
   - `BACKUP_PASSPHRASE` = kata sandi dari langkah 2
4. **Coba jalankan sekali.** Tab **Actions → Backup Database → Run
   workflow**. Kalau hijau, buka run itu dan cek ada artifact
   `deera-db-...` di bagian bawah.

Kalau secret belum diisi, workflow langsung gagal dengan pesan jelas dan
tidak mengunggah apa pun.

## Restore

Restore selalu ke **project Supabase baru** dulu, jangan langsung ke
production. Butuh `psql` dan `gpg` di komputer.

1. Unduh artifact dari run yang diinginkan (file `.zip`), ekstrak sampai
   dapat `deera-db-<tanggal>.tar.gz.gpg`.
2. Buka enkripsi dan ekstrak:

   ```sh
   gpg -d deera-db-<tanggal>.tar.gz.gpg | tar -xz
   ```

   (gpg akan menanyakan kata sandi backup.)
3. Buat project Supabase baru, ambil connection string Session pooler-nya,
   lalu:

   ```sh
   psql \
     --single-transaction \
     --variable ON_ERROR_STOP=1 \
     --file roles.sql \
     --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql \
     --dbname "<connection string project baru>"
   ```

4. Cek tabel dan jumlah baris penting (`products`, `stok_warna`, `sales`).
   Kalau sudah benar, baru putuskan apakah app diarahkan ke project baru.

## Catatan

- Jadwal GitHub bisa telat beberapa menit sampai satu jam saat ramai.
- Di repo publik, GitHub mematikan jadwal otomatis kalau repo tidak ada
  aktivitas (commit) selama 60 hari. Kalau itu terjadi, aktifkan lagi di
  tab Actions.
- Artifact repo publik tidak memakai kuota penyimpanan berbayar.
- Sumber cara backup/restore: dokumentasi Supabase "Database Backups" dan
  "Restore a Platform Project to Self-Hosted".
