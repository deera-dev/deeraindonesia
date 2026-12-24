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
3. **Tidak ada batas biaya (cost-cap) — diputuskan tidak perlu.** Denny
   (12 Des 2026): kredit fal.ai diisi di depan (biasanya $20), jadi saldo itu
   sendiri yang jadi batas. Studio tidak menolak generate karena biaya;
   biaya tetap dicatat dan ditampilkan.
4. **Biaya tersimpan di dua tempat.** Foto dan video Generate/History ada di
   `ai_generation_sets.total_cost`/`video_cost` (Rp), biaya Content Studio di
   `ai_cost_log.cost_usd` (USD, kurs tetap Rp 17.900/USD di kode). Data live
   per 12 Des 2026: `ai_cost_log` belum punya baris `nano_banana_pro`,
   `kontext_crop` atau `kling_video_clip`, jadi belum ada yang terhitung dobel,
   dan membaca `ai_cost_log` saja akan melewatkan ±Rp 830 ribu biaya set foto.
   Dashboard Studio karena itu tetap menjumlah keduanya seperti deerastudio.
   Kalau nanti Edge Function mulai mencatat foto set ke `ai_cost_log`, rumus
   dashboard perlu disesuaikan supaya tidak dobel.
   **Kenapa catatan biaya deerastudio lebih kecil dari kredit fal.ai yang
   terpakai** (dilaporkan Denny, dicek dari kode dan data live):
   - Regenerate menimpa `ai_generations.cost` (selalu diisi 2.700), tidak
     menambah. Foto yang diulang 5 kali tercatat 1 kali.
   - Regenerate, lineup warna dan generate bebas tidak menambah
     `ai_generation_sets.total_cost`, padahal dashboard lama membaca kolom
     itu. Data live: jumlah `ai_generations.cost` Rp 965.920 vs
     `total_cost` Rp 778.980.
   - Request yang mati karena batas waktu server tetap ditagih fal.ai tapi
     tidak dicatat (2 set masih `processing`).
   - Harga foto/video ditulis manual (Rp 2.700/foto, Kling $0.112/detik,
     kurs Rp 17.900); hanya AI teks yang memakai biaya asli dari respons.
   Studio baru: dashboard menjumlah `ai_generations.cost` + `video_cost`
   (bukan `total_cost`), dan menampilkan sisa kredit serta biaya asli bulan
   ini langsung dari fal.ai lewat Edge Function `studio-fal-account`
   (`GET /v1/account/billing?expand=credits` dan
   `GET /v1/models/billing-events`, kunci fal.ai jenis BILLING/READONLY di
   secret `FAL_BILLING_KEY`). Edge Function AI berikutnya wajib menambah
   satu baris `ai_cost_log` per panggilan fal.ai (tidak pernah menimpa),
   dicatat begitu fal.ai selesai, sebaiknya dengan `request_id` supaya bisa
   dicocokkan ke billing-events.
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
5. **Helper biaya** (`_shared/ai-cost.ts`: catat tiap panggilan) dan sisa
   kredit fal.ai di dashboard (`studio-fal-account`). Tanpa cost-cap, lihat
   temuan #3.
6. **AI teks** (kelompok C) lewat Edge Function — paling murah untuk
   membuktikan alur fal.ai di Deno.
7. **AI gambar/video** (kelompok D/E) dengan pola antrean + polling.
8. **Template kolase/poster** (kelompok F) setelah keputusan temuan #2.

Langkah 6-8 butuh secret di Supabase dan deploy Edge Function, jadi baru
bisa dites setelah backup database jalan dan Denny setuju.

## 4. Status porting (19 Des 2026)

"Live" artinya Edge Function sudah di-deploy ke Supabase. "Di repo" artinya
kodenya sudah ada tapi fungsinya belum di-deploy, jadi belum bisa dipakai.
Semua deploy butuh izin Denny.

| Fitur deerastudio | Di Studio baru | Status |
| --- | --- | --- |
| Dashboard biaya + sisa kredit fal.ai | Dashboard, `studio-fal-account` | Live |
| History, hapus, pindah produk, publish | History, `studio-publish` | Live |
| Content Studio CRUD | Konten | Live (tanpa Edge Function) |
| Caption AI | Konten, `studio-ai-text` action `caption` | Live |
| Generate set foto (`generate-set`) | Generate, `studio-ai-image` `generateSet`/`poll` | Live |
| Tambah warna seri, generate ulang 1 foto | History, `studio-ai-image` `addSeri`/`regenerate` | Live |
| Kolase 2 foto, poster | History dan Konten, `studio-template` `collage`/`poster` | Di repo (belum di-deploy) |
| Lineup warna | History, `studio-template` `lineupStart`/`lineupFinish` | Di repo (belum di-deploy) |
| Saran judul, teks bawah, alur cerita, alur cerita grup | Konten, `studio-ai-text` `headline`/`bottomCaption`/`storyboard`/`groupStoryboard` | Live |
| Generate bebas, foto marketing, foto gabungan | Generate Bebas dan Konten, `studio-ai-freeform` `start`/`marketing`/`combo`/`poll` | Live (migrasi `20261219_freeform_generations_fal_request_id.sql` sudah jalan) |
| Video Reel (Kling + gabung) | Konten, `studio-ai-video` `start`/`status` | Live |
| Jadwal sebulan | Konten (browser memanggil `caption` per tanggal) | Live (ikut `studio-ai-text`) |
| Publish konten ke Instagram, status Instagram | Konten (tombol kirim di kartu konten), `studio-content-publish` `status`/`publish`/`publishCheck` | Live. Baru bisa dipakai setelah secret `INSTAGRAM_ACCESS_TOKEN` dan `INSTAGRAM_BUSINESS_ACCOUNT_ID` diisi (butuh Meta App Review, di deerastudio juga belum aktif). Tombolnya tidak muncul selama belum terhubung. |
| `upload-working-image`, `backfill-thumbs` | Tidak perlu | Upload sudah lewat Cloudinary, thumbnail lewat transformasi URL Cloudinary. |
| `suggest-combo-scene` | Foto Gabungan Produk, alur cerita grup dengan jumlah foto 1 | Di repo (sama fungsinya, tidak dibuat terpisah) |
| `generations/[id]/generate-video` | Tidak perlu | Di deerastudio sudah dimatikan (menjawab 410), diganti video Reel di Konten. |
| Riwayat: produk yang sudah punya foto tapi belum pernah digenerate, kolase dari foto produk (deerastudio PR #36) | History, `studio-template` `collage` menerima `leftImageUrl`/`rightImageUrl` (hanya foto Cloudinary) | Di repo (fungsi `studio-template` perlu di-deploy ulang) |
| Pin brand DEERA asli ikut dikirim ke AI, larangan logo dan tulisan tambahan, tab Pin Brand di Presets (deerastudio PR #37) | Generate, Tambah Warna Seri, Generate Ulang, Kunci Produk; Presets > Pin Brand; `studio-ai-image` `brandPin`/`setBrandPin` | Di repo (fungsi `studio-ai-image` perlu di-deploy ulang). Foto pin dibaca dari Cloudinary `deera/studio/brand/pin`, sama dengan yang dipakai deerastudio. Kalau foto pin belum ada, generate tetap jalan tanpa pin. |
| Pilihan background Auto/Preset di Generate Ulang, default Auto (deerastudio PR #27 dan #37) | History > Generate ulang, `studio-ai-image` `regenerate` (`backgroundMode`, `backgroundPresetId`) | Di repo (ikut deploy `studio-ai-image`). Rekomendasi preset: "Fashion Show Runway". Tidak dipakai kalau Kunci Produk dicentang. |

Catatan yang beda dari deerastudio:

- Semua panggilan gambar AI lewat antrean fal.ai (kirim, simpan
  `request_id`, cek lewat poll), bukan menunggu sinkron.
- Hasil gambar disimpan ke Cloudinary, bukan R2 (kunci R2 tidak ada di
  Supabase). Video Reel juga disalin ke Cloudinary setelah selesai.
- Template (kolase, poster, lineup) dirender di Edge Function dengan
  `npm:satori` + `npm:@resvg/resvg-wasm`. Sudah jalan di Deno 2.9 lokal
  (sekitar 0,7 detik per gambar), tapi belum dites di server Supabase, jadi
  batas CPU Edge Function masih jadi risiko. Foto dikecilkan dulu lewat
  transformasi Cloudinary supaya render lebih ringan.
- Font dan logo template diambil dari GitHub (raw.githubusercontent.com)
  saat fungsi pertama kali jalan, dikunci ke satu commit supaya isinya
  tidak berubah. Kalau file di `studio-template/assets/` diganti, alamat
  commit di `ASSET_BASE_URL` (`assets.ts`) juga harus diganti.
- Status video Reel dan lineup warna dipegang browser. Kalau halaman
  ditutup sebelum selesai, hasilnya tidak tersimpan (biaya fal.ai tetap
  terpakai).
- Generate ulang menambah biaya per foto (bukan menimpa), dan setiap
  panggilan fal.ai menambah satu baris `ai_cost_log` (temuan #4).
