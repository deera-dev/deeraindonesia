# Pindah dari Vercel ke Cloudflare

Status: disiapkan 30 Des 2026, **belum ada alamat yang pindah**. Tiap alamat live baru dipindah
setelah Denny bilang ya untuk aplikasi itu. Vercel tetap jalan selama masa pindah.

## Pilihan

- **Cloudflare Workers dengan static assets**, bukan Pages. Dokumentasi Cloudflare sekarang
  mengarahkan proyek baru ke Workers, termasuk halaman awal Pages sendiri.
- **Yang membangun: GitHub Actions** (`.github/workflows/cloudflare.yml`), bukan Workers Builds.
  Cukup satu token untuk kelima aplikasi, tidak ada 5 proyek yang diisi satu per satu, tidak ada
  jatah build Cloudflare, dan alamat bisa dipindah tanpa menghapus record DNS dulu.
- `deera.id` harus ada di akun Cloudflare yang sama dengan token.

## Yang bergantung ke Vercel

| Bagian | Aplikasi | Di Cloudflare |
| --- | --- | --- |
| `vercel.json` rewrites (link dalam membuka aplikasi) | semua | `not_found_handling` di `cloudflare/<app>.jsonc` |
| `vercel.json` headers | semua | `cloudflare/_headers`, dites sama dengan `vercel.json` |
| `Strict-Transport-Security` (ditambah Vercel sendiri) | semua | `cloudflare/_headers` |
| Alih http ke https (otomatis di Vercel) | semua | setelan zona **Always Use HTTPS** |
| `deploymentEnabled`, `scripts/vercel-ignore.sh` | semua | `cloudflare/needs-deploy.mjs` |
| `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA` di `versionPlugin.js` | semua | `cloudflare/build.mjs` dan commit git |
| `middleware.js` (`@vercel/edge`, halaman untuk bot) | Katalog | `cloudflare/workers/catalog.js`, file aslinya dipakai apa adanya |
| `api/sitemap.js` | Katalog | sama |
| `api/track.js` (`x-vercel-ip-country`, `-country-region`, `-city`) | Katalog | sama, isinya dari `request.cf` |
| Alih `www.deera.id` ke `deera.id` | Katalog | Worker `deera-www` |
| `api/resolve-maps-link.js` | Admin | `cloudflare/workers/admin.js` |
| `refresh_app_versions()` di database membaca `https://<app>.deera.id/version.json` | semua | alamat sama, tidak berubah |
| Alamat `-dev` di balik login Vercel | semua | terbuka, tetap pakai login aplikasi, `noindex` |

Nama environment variable: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
`VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_VAPID_PUBLIC_KEY` (Admin, POS),
`VITE_GOOGLE_MAPS_API_KEY` (Admin). Opsional di Katalog: `VITE_ADMIN_URL`, `VITE_GTM_ID`,
`VITE_GA_MEASUREMENT_ID`. Semua nilai `VITE_*` memang ikut terkirim ke browser. Lima yang pertama
ada di `cloudflare/public.env` (disalin dari `.env.example`), kunci Google Maps lewat GitHub secret.
Sebelum alamat dipindah, workflow membandingkan nilai build dengan aplikasi yang live dan berhenti
kalau ada yang beda. Yang ditampilkan cuma namanya.

## Yang tidak berubah untuk pengguna

Alamat tiap aplikasi tetap, jadi login, aplikasi yang terpasang di HP, izin notifikasi, dan nota
offline Kasir (IndexedDB) tetap ada. `sw.js` dan `site.webmanifest` sama persis. Aturan simpan di
browser juga sama (`max-age=0, must-revalidate`).

## Sekali saja di awal (Denny)

1. Cloudflare, akun yang punya `deera.id`: **Manage account → Account API tokens → Create token**,
   template **Edit Cloudflare Workers**, batasi ke akun ini dan domain `deera.id`.
2. GitHub repo ini: **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN`: token dari langkah 1
   - `VITE_GOOGLE_MAPS_API_KEY`: salin dari environment variable project Vercel `deera-admin`
3. Cloudflare, domain `deera.id`:
   - **DNS → Records → Export**, simpan filenya. Ini yang dipakai kalau mau balik.
   - **SSL/TLS → Edge Certificates**: sertifikat `*.deera.id` Active, **Always Use HTTPS** nyala.
   - **Security → Settings**: **Bot fight mode** mati, dan **AI Crawler and Agent access policies**
     Allow semua. Kalau tidak, bot Google, WhatsApp, dan pencatat versi bisa ketahan.

Setelah token ada, merge ke `master` belum memindahkan apa pun: aplikasi yang belum pernah
dijalankan manual dilewati.

## Langkah per aplikasi

Semua lewat **Actions → Cloudflare → Run workflow** (bisa dijalankan Claude setelah Denny bilang ya).

1. **Latihan di `-dev`**: app = aplikasinya, target `dev`, attach nyala. Workflow membangun, memasang
   alamat `-dev`, lalu mengecek halaman, link dalam, versi, header (dibanding yang live), dan bagian
   server. `-dev` memakai database asli.
2. **Denny coba `-dev`** di HP.
3. **Pindah live**: target `live`, attach nyala, dari `master`. Record DNS diganti langsung, tanpa
   dihapus dulu. HP yang masih ingat alamat lama tetap dilayani Vercel sampai ingatannya habis,
   jadi tidak ada jeda yang direncanakan.
4. **Cek**: workflow hijau, lalu buka aplikasinya di HP seperti daftar di bawah.

| Urutan | Usulan waktu | Yang dicoba setelah pindah |
| --- | --- | --- |
| Studio | Sabtu 2 Jan | login, buka satu produk, Generate satu foto |
| Finance | Minggu 3 Jan | login, buka Kas, simpan satu catatan |
| Admin | Selasa 5 Jan | login, buka produk, tempel link Google Maps di Ngorder, notifikasi |
| Kasir | Sabtu 9 Jan | sebelum pindah semua HP online dan tidak ada nota yang belum terkirim; sesudahnya satu nota, cetak struk, lalu mode pesawat dan satu nota offline |
| Katalog | Selasa 12 Jan | buka dari HP, kirim link produk ke WhatsApp (gambar muncul), `deera.id/sitemap.xml`, halaman Trafik mencatat kota, Search Console → URL Inspection |

Hari pasar (Senin dan Kamis Cideng, Jumat Tegalgubug) dan malam sebelumnya dihindari. Kasir dapat dua
hari tenang sebelum Cideng.

## Cara balik

**Rilis baru bermasalah, Cloudflare-nya baik-baik saja** (sekitar 1 menit):
Cloudflare → Workers & Pages → `deera-<app>` → Deployments → versi sebelumnya → Rollback. Atau revert
PR-nya.

**Balik ke Vercel** (sekitar 5 menit kerja, ditambah sampai 5 menit sampai semua HP ikut):

1. Cloudflare → Workers & Pages → `deera-<app>` → Domains → hapus alamatnya.
2. `deera.id` → DNS → Records → buat lagi record alamat itu persis seperti di file export, **DNS only**.
3. Buka aplikasinya, cek versi di menu akun.

Katalog punya dua alamat: `deera.id` di `deera-catalog` dan `www.deera.id` di `deera-www`. Selama
masa ini domain di project Vercel **jangan dihapus**, supaya Vercel langsung melayani lagi. Kasir
tetap bisa dibuka dan mencatat nota offline selama jeda.

Vercel ikut memasang tiap merge ke `master` sampai dimatikan, jadi versi cadangannya mutakhir selama
jatah hariannya cukup.

## Setelah semua pindah

1. Seminggu aman per aplikasi: matikan deploy Vercel-nya (`deploymentEnabled` semua `false`).
2. Kelima aplikasi aman: hapus domain dan project di Vercel, `apps/*/vercel.json`,
   `scripts/vercel-ignore.sh`, `@vercel/edge`, dan perbarui `DEPLOYMENT.md`.
3. `ai.deera.id` (Studio lama, project `deerastudio`) tidak ikut pindah.

## Biaya

- Halaman, gambar, dan file aplikasi: gratis tanpa batas di Workers.
- Bagian server (halaman depan dan produk Katalog, sitemap, pencatat pengunjung, link Google Maps,
  `www`): gratis 100.000 permintaan sehari untuk satu akun. Kalau lewat, bagian itu menolak sampai
  07.00 WIB. Studio, Finance, dan Kasir tidak kena.
- Paket berbayar mulai $5 sebulan: 10 juta permintaan, lalu $0,30 per sejuta.
- GitHub Actions: gratis selama repo publik. Kalau repo dibuat privat, jatahnya dihitung per menit.
