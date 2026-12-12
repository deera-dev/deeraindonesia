# Audit M7 — Studio bagian AI (2026-12-12)

Audit sebelum porting fitur AI deerastudio (`deera-dev/deerastudio`, Next.js
15) ke `apps/studio` (Vite + TanStack Router + Edge Functions). Dibaca dari
kode deerastudio komit terbaru `main` dan skema DB live (lihat
`supabase/migrations/20261212_studio_ai_tables_baseline.sql`). Belum ada
kode yang dipindahkan saat audit ini ditulis.

## 1. Inventaris

**10 halaman** (5.626 baris): `generate` (1.001), `history` (1.093),
`lineup-warna` (916), `dashboard` (432), `content` (335), `generate-bebas`
(255), plus `login`/`models`/`poses`/`presets` yang SUDAH diporting di M3.

**32 API route** (3.370 baris), dikelompokkan menurut ketergantungannya:

| Kelompok | Route | Ketergantungan berat |
| --- | --- | --- |
| A. Baca/CRUD DB saja | `generation-sets/[id]` GET, `generation-sets/ensure`, `generation-sets/[id]/lineup-color-order`, `generation-sets/[id]/lineup-color-refs`, `generation-sets/[id]/transfer`, `content-posts` POST, `content-posts/[id]` PATCH/DELETE | tidak ada |
| B. Publish | `generation-sets/[id]/publish` (sudah jadi Edge Function `studio-publish`), `content-posts/[id]/publish` | Cloudinary, Instagram Graph API |
| C. AI teks (murah, cepat) | `content/generate-caption`, `content/generate-calendar`, `content/suggest-headline`, `suggest-storyboard`, `suggest-group-storyboard`, `suggest-bottom-caption`, `suggest-combo-scene` | fal.ai `openrouter/router` |
| D. AI gambar (mahal, lambat) | `generate-set` (550 baris), `generations/[id]/regenerate` (572), `generation-sets/[id]/add-seri` (278), `generate-bebas`, `content/generate-marketing-photo`, `content/generate-combo-photo`, `generation-sets/[id]/color-lineup` (201) | fal.ai Nano Banana Pro / Kontext, R2, `sharp` |
| E. AI video | `content/generate-video` (+`/status`), `generate-video-motion`, `generations/[id]/generate-video` | fal.ai Kling + ffmpeg-merge |
| F. Render gambar template | `generation-sets/[id]/collage`, `content/render-poster`, bagian kolase di `regenerate`/`color-lineup` | `next/og` `ImageResponse` (satori), font lokal, R2 |
| G. Lain-lain | `upload-working-image` (R2), `admin/backfill-thumbs` (sharp), `content/instagram-status` | R2, sharp |

Secret yang dipakai server deerastudio: `FAL_KEY`, `R2_*` (Cloudflare R2),
`CLOUDINARY_*`, `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_BUSINESS_ACCOUNT_ID`,
`INSTAGRAM_GRAPH_API_VERSION`, `SUPABASE_SERVICE_ROLE_KEY`.

## 2. Temuan

1. **Batas waktu Edge Function.** 5 route set `maxDuration = 300` dan
   menunggu fal.ai secara sinkron (`fal.subscribe`). Edge Function Supabase
   punya batas waktu per request yang lebih pendek. Kelompok D dan E tidak
   bisa dipindah 1:1. Perlu pola antrean: Edge Function `submit` ke antrean
   fal.ai (`fal.queue.submit`) lalu simpan `request_id`, status dicek lewat
   polling (pola ini SUDAH dipakai video: `video_clip_jobs`, status route).
2. **`sharp` dan `next/og` tidak jalan di Deno.** `mirror-output`
   (thumbnail), `composite-garment`, dan 4 template kolase/poster
   bergantung ke keduanya. Pilihan: (a) render template di browser
   (canvas/`html-to-image`, sudah dipakai POS untuk struk), (b) transformasi
   Cloudinary untuk thumbnail, (c) satori versi Deno (`npm:satori` +
   `resvg-wasm`). Perlu diputuskan per template; yang paling murah risikonya
   (a) untuk kolase, (b) untuk thumbnail.
3. **Tidak ada batas biaya (cost-cap).** Semua panggilan berbayar langsung
   jalan; biaya baru dicatat setelahnya (`ai_cost_log`, best-effort). Usul:
   satu helper `_shared/ai-budget.ts` di Edge Function yang menjumlah
   `ai_cost_log` bulan berjalan dan menolak panggilan baru kalau melewati
   batas (angka batas disimpan sebagai secret/env, bukan di kode). Butuh
   keputusan Denny soal angka batasnya.
4. **Biaya tersimpan di dua tempat.** Foto dan video Generate/History ada di
   `ai_generation_sets.total_cost`/`video_cost` (Rp), biaya Content Studio di
   `ai_cost_log.cost_usd` (USD, kurs tetap Rp 17.900/USD di kode). Data live
   per 12 Des 2026: `ai_cost_log` belum punya baris `nano_banana_pro`,
   `kontext_crop` atau `kling_video_clip`, jadi belum ada yang terhitung dobel,
   dan membaca `ai_cost_log` saja akan melewatkan ±Rp 830 ribu biaya set foto.
   Dashboard Studio karena itu tetap menjumlah keduanya seperti deerastudio.
   Kalau nanti Edge Function mulai mencatat foto set ke `ai_cost_log`, rumus
   dashboard perlu disesuaikan supaya tidak dobel.
5. **`ai_cost_log` diisi pakai service-role.** RLS cuma mengizinkan SELECT
   untuk user login. Di Edge Function, insert biaya butuh service-role key
   (atau RPC `security definer` khusus insert biaya) — satu-satunya tempat
   Studio butuh hak lebih dari JWT user.
6. **Search riwayat cuma kode produk.** History deerastudio mencari
   `product_kode` saja, padahal set sampel tampil dengan `sampel_nomor`.
   Saat porting, search ikut mencari `sampel_nomor`.
7. **Hak tabel `anon`.** Semua tabel Studio memberi hak penuh ke role `anon`
   (bawaan Supabase); aman karena RLS hanya mengizinkan user login. Bisa
   dirapikan nanti bersama sapu bersih RLS (§6 #3 di status doc).
8. **Data produksi bersama.** `ai_generation_sets.product_kode` FK ke
   `products(kode)` `ON UPDATE CASCADE`; `transfer` dan `publish` menulis
   `products`. Kedua route ini harus tetap mencatat `product_history`
   (sudah dilakukan `studio-publish`).

## 3. Urutan porting yang diusulkan

Termurah dan tanpa biaya AI dulu, supaya pola terbukti sebelum menyentuh
panggilan berbayar:

1. **History baca-saja** (daftar, search, halaman, detail) — kelompok A.
2. **Dashboard** (ringkasan set, biaya dari set + `ai_cost_log`, konten) — baca-saja.
3. **History aksi tanpa AI**: hapus set, pindah produk (`transfer`),
   tombol Publish memanggil `studio-publish` (sudah deploy, belum pernah
   dites end-to-end).
4. **Content Studio CRUD** (`content_posts`) tanpa AI.
5. **Helper biaya + cost-cap** (`_shared/ai-budget.ts`, test Deno) — WAJIB
   sebelum langkah 6.
6. **AI teks** (kelompok C) lewat Edge Function — paling murah untuk
   membuktikan alur fal.ai di Deno.
7. **AI gambar/video** (kelompok D/E) dengan pola antrean + polling.
8. **Template kolase/poster** (kelompok F) setelah keputusan temuan #2.

Langkah 6-8 butuh secret di Supabase dan deploy Edge Function, jadi baru
bisa dites setelah backup database jalan dan Denny setuju.
