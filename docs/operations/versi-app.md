# Versi app dan ajakan muat ulang

Tiap app (Admin, POS, Finance, Studio, Catalog) tahu versinya sendiri dan
membandingkannya dengan versi production yang tercatat di database.

## Kenapa perlu

App ini SPA/PWA. Setelah dibuka, JavaScript-nya tetap jalan di memori HP
(apalagi kalau dipasang di layar utama). Deploy baru di Vercel tidak ikut
masuk sampai halaman benar-benar dimuat ulang, jadi app bisa tetap versi lama
berhari-hari sampai ditutup paksa. Service worker di Admin dan POS hanya untuk
notifikasi (tidak ada `fetch` handler), jadi bukan penyebabnya.

## Cara kerja

1. **Penanda versi saat build** — plugin `deeraVersion()`
   (`packages/shared/build/versionPlugin.js`, dipasang di `vite.config.js` tiap
   app) mengisi konstanta `__DEERA_BUILD__` (`version` = 7 huruf awal commit,
   `builtAt`, `env` = `VERCEL_ENV` atau `local`) dan menulis `version.json` di
   hasil build.
2. **Versi production di database** — tabel `app_versions` (satu baris per
   app). Cron `refresh-app-versions` tiap 2 menit memanggil
   `refresh_app_versions()`, yang membaca `https://<app>.deera.id/version.json` (Catalog: `https://deera.id/version.json`)
   lewat `pg_net` dan menyimpan versi yang benar-benar sedang live. Jadi tidak
   perlu secret di Vercel atau langkah tambahan saat deploy. Studio belum punya
   alamat production (`url` masih kosong), isi kalau sudah live.
3. **Baca dari app** — Edge Function `app-version` aksi `latest` → RPC
   `get_app_version(p_app)`. Di app: `useAppVersion(app)`
   (`packages/shared/hooks/useAppVersion.ts`), dicek saat dibuka, tiap 5 menit
   selama app tampil, saat kembali ke app, dan saat online lagi.
4. **Tampilan** — `AppVersionInfo` (di menu profil/akun) menampilkan "Versi app
   ini" dan "Versi terbaru". `AppUpdatePrompt` (dipasang di `main.tsx`)
   menampilkan kotak "Ada versi baru" dengan tombol Muat Ulang / Nanti (Nanti =
   sembunyi 30 menit). Ajakan hanya muncul kalau versi production lebih baru
   dari versi yang sedang jalan dan app ini build production.
5. **POS** — ajakan ditahan selama keranjang kasir berisi (`holdWhile`), dan
   tidak pernah memuat ulang sendiri. Kalau offline, cek versi diam saja.
6. **Chunk lama hilang** — `installStaleChunkReload()` memuat ulang sekali
   kalau file JS lama sudah tidak ada setelah deploy (`vite:preloadError`).

## Cek manual

```sql
select app, version, built_at, checked_at, changed_at from app_versions order by app;
```
