# Stack Rewrite 2026 — Status & Aturan Kerja

> Dokumen ini dibuat 8 November 2026 supaya sesi Claude Code manapun — termasuk
> sesi baru tanpa riwayat percakapan sama sekali — bisa langsung paham sedang
> di tahap apa, aturan apa yang sudah disepakati, dan risiko apa yang belum
> beres. Baca ini SEBELUM menyentuh kode kalau sedang melanjutkan rewrite ini.
> Update bagian "Status Milestone" setiap kali satu milestone selesai — jangan
> ditunda sampai akhir.

## 0. Prinsip kerja umum (bukan cuma rewrite ini)

Ada di `CLAUDE.md` bagian **"Prinsip Kerja Umum"** (paling atas, sebelum §1
Gambaran Proyek): think before coding, simplicity first, surgical changes,
goal-driven execution. Sumber asli tersimpan verbatim di
`docs/reference/coding-principles.md` + `coding-principles-examples.md`.
Referensi arsitektur target yang jadi acuan seluruh rewrite ini (stack,
BFF, folder structure) ada di `docs/reference/target-stack-readme.md` —
baca itu kalau mau tau PERSIS kenapa sebuah konvensi dipilih begini, bukan
cuma "pokoknya begini".

⚠️ Ada 1 konflik aturan yang belum diputuskan user: soal boleh/tidaknya
komentar kode — lihat catatan di `CLAUDE.md` bagian "Prinsip Kerja Umum".
Sengaja ditunda (user: "nanti saja gak masalah") — jangan tanya ulang.

Ada juga **"Prinsip UX/Produk"** (7 poin, ditempel user 2026-11-09) di
`CLAUDE.md` tepat di bawah "Prinsip Kerja Umum" — berpusat-pengguna,
usability, navigasi konsisten, feedback cepat, performa, aksesibilitas,
UX writing. Ini KRITERIA AUDIT tambahan tiap milestone M4-M7 (bukan cuma
"lulus test" — juga "apakah gampang dipakai kasir/staff yang belum pernah
lihat UI baru ini"), bukan item kerjaan satu kali. 2 poin (performa,
aksesibilitas) belum ada pengecekan otomatis — masih manual/kualitatif.

## 1. Apa ini

Rewrite total 4 app lama (`catalog`, `admin`, `pos`, `finance`) dari
JS/JSX + React Router + Supabase client langsung, ke:

- **TypeScript ketat** (`strict`, `noUncheckedIndexedAccess`, dll — lihat `tsconfig.base.json`)
- **TanStack Router** (code-based, bukan file-based) menggantikan React Router v7
- **TanStack Query** (tetap dipakai, sudah lama jadi standar)
- **Zustand** (tetap, state client-only)
- **Zod** untuk validasi di setiap boundary (env var, request/response Edge Function)
- **Biome** menggantikan ESLint + Prettier
- **BFF via Supabase Edge Functions** — browser TIDAK PERNAH panggil
  `supabase.from(...)` langsung lagi, semua lewat Edge Function
  `{action, input}` dispatch (lihat `supabase/functions/_shared/actions.ts`).
  Pengecualian yang disengaja: Supabase Auth, Realtime, dan inti
  offline-sync POS (Dexie) — ini TIDAK diubah, lihat `CLAUDE.md` §7/§13.
- Plus **app ke-5, `apps/studio`** — porting dari repo terpisah
  `deera-dev/deerastudio` (Next.js, AI photo/video generation untuk
  katalog + content marketing), ke stack yang sama di atas.
- Plus **design system baru, "Aurum"**, dipakai bersama di ke-5 app
  (lihat §4).

Alasan urutan pengerjaan (termudah/paling-gak-kritis dulu): lihat §3.

## 2. Status Milestone (UPDATE INI SETIAP MILESTONE SELESAI)

> **Dicek ulang ke kode 2026-12-19** (branch `refactor`, komit `a91f815`,
> setelah PR #172). Kolom Status + kalimat pertama tiap Catatan yang diawali
> "**Per 2026-12-19**" adalah kondisi terkini; sisa catatan di belakangnya
> riwayat per tanggal yang disebut (termasuk "Per 2026-12-12"). Hitungan
> file = file sumber non-test, tanpa file config. Daftar Edge Function live
> dicek baca-saja lewat `list_edge_functions` (24 fungsi ACTIVE). Test suite
> & `tsc` TIDAK dijalankan saat pengecekan ini (cuma baca kode), jadi "hijau"
> di bawah tetap klaim sesi terakhir yang menjalankannya.
>
> Perkiraan kasar posisi keseluruhan: ±setengah jalan. Selesai: M0, M2
> (kecuali Edge Function), TS + TanStack Router di Admin, Finance, Studio.
> Sebagian: M1, M3a, M3, M4, M5, M7 (fungsi AI Studio sudah live semua). Belum disentuh: M6 (POS), M8.

> ⚠️ **Jangan tertukar penomoran.** `M1`–`M21` di
> `docs/product/roadmap.md` (dan `pr-plan.md`) itu temuan audit Juli 2026
> kategori *Medium* (mis. M4 di sana = XSS `dangerouslySetInnerHTML` di
> `ConfirmModal`), BUKAN milestone rewrite. Milestone rewrite cuma M0–M8 +
> M3a + M-later di tabel ini. Kalau nyebut milestone di commit/laporan,
> pakai penomoran tabel ini; kalau nyebut temuan audit, tulis lengkap
> (mis. "roadmap.md M4" atau ID PR-nya).

| # | Milestone | Status | Catatan |
|---|---|---|---|
| M0 | Tooling bootstrap (Biome, Husky, commitlint, CI skeleton) | ✅ Selesai | |
| M1 | `packages/shared` → TS + Zod + Edge-Function callers | 🟡 Sebagian (dicek 2026-12-19) | **Update 2026-12-26**: fitur shared `stok`, `products`, `profiles`, `transfers`, `keep` dan `upsertProfile` (auth) sekarang lewat Edge Function (`invokeEdgeFunction` + Zod); 0 `.from()`/`.rpc()` langsung lagi di `packages/shared/features`. Function di-deploy 26 Des atas izin Denny: `stok` v4 (lokasi + kolom ngorder), `products` v7 (`list` pakai JWT pemanggil, aksi Catalog tetap anon), `profiles` v4 (`list` baru, `upsert` hanya baris sendiri), `transfers` v4 (reject/update cek status dari DB, approve RPC 1 argumen), `keep` v1 baru (`active-items`). Sisa `supabase.auth.*` di `auth` memang tetap langsung. Belum dites dari browser oleh Denny. **Update 2026-12-20**: pemanggil Edge Function bersama ✅ `packages/shared/lib/edgeFunction.ts` (`invokeEdgeFunction(nama, action, input, skemaZod?)`: kirim `{action,input}`, ambil pesan error asli dari function walau status bukan 2xx, validasi respons pakai Zod). Admin `produk-crud`/`stok-opname-crud` sudah pakai ini. Zod ditambah di `profiles`. **Belum pindah jalur**: function `stok` yang live belum kenal lokasi/kolom `ngorder`, jadi fitur shared belum boleh dialihkan ke function `products`/`stok`/`transfers`/`profiles` sebelum function-nya di-deploy ulang dan dites dari browser. Finance belum memanggil function `finance-*` (milik sesi Finance). **Per 2026-12-19**: TS penuh (58 file `.ts/.tsx`, sisa `.js` cuma config `tailwind.status.js`). Zod baru dipakai di 5 file. Edge-Function caller bersama belum ada: fitur shared masih 12 `.from()` + 1 `.rpc()` langsung. Folder `packages/shared/coverage/` (85 file hasil generate) masih ter-commit. **Update sore 2026-12-12 (sesi refactor, PR #143)**: konversi TS `packages/shared` ✅ — 21 file `.js` (`lib/*`, `keep`, `profiles`, `map-quota`, `useScrollVisibility`) + 7 komponen `.jsx` → `.ts/.tsx`; sisa `.js` cuma config (`tailwind.status.js`, `vitest.config.js`) dan file test. Yang masih kurang dari M1: Zod di fitur baru, Edge-Function caller. **Per 2026-12-12 (pagi)**: lapisan inti sudah TS (`lib/supabase.ts`, `queryClient.ts`, `constants.ts`, `geocode.ts`, fitur `auth`/`products`/`stok`/`transfers`/`theme`/`toast`, komponen `aurum/*`), tapi masih ±30 file sumber `.js/.jsx`: semua `lib/*` lain (`bepUtils`, `marketDay`, `cloudinary`, `storeInfo`, `waFormat`, `blePrinter`, `tsplImage`, `escposImage`, `mediaUpload`, `internalDevice`, `themeColors`), fitur `keep`/`profiles`/`map-quota`, komponen lama (`BackToTop`, `ThemeToggle`, `ToastContainer`, `PasswordInput`, `LogoutConfirmModal`, `ScanKartuModal`, `ScaleToFitPreview`), `hooks/useScrollVisibility.js`. Sebagian besar ditambah/dipakai fitur master setelah M1 ditandai selesai. Edge-Function caller di shared belum dipakai: fitur shared masih `supabase.from()`/`.rpc()` langsung (±12 titik). Folder `packages/shared/coverage/` (hasil generate) ikut ter-commit. |
| M2 | Catalog → TS + Edge Functions + TanStack Router | ✅ Kode selesai, menunggu tes langsung | **Per 2026-12-26**: kode lama dan warna lama sudah dibersihkan; sisa hanya tes di browser oleh Denny. **Per 2026-12-24**: Catalog tidak lagi memanggil tabel/RPC langsung. Produk lewat aksi `listPublic` (view `products_public`, tanpa hpp) dan 4 lencana lewat aksi `soldOut`/`limitedStok`/`baru`/`terlaris` di Edge Function `products` (v6 live sejak 24 Des, isi live dicek sama dengan repo). **Per 2026-12-19**: tidak berubah — masih 1 `.from("products_public")` + 4 `.rpc()` langsung, belum lewat Edge Function `products`. **Per 2026-12-12**: TS penuh (0 file `.js/.jsx` sumber), TanStack Router, Aurum ✅. Bagian Edge Function BELUM: `apps/catalog/src/shared/products/api.ts` masih baca `products_public` langsung lewat `supabase.from()`, plus 4 panggilan `.rpc()` — belum lewat Edge Function `products` (yang sudah deploy). Sengaja ditunda (pola deferred §6.10), bukan lupa — tapi tetap utang M2 yang harus beres sebelum M8. Sudah pakai Aurum sejak 2026-11-20, lihat baris "Retrofit Catalog ke Aurum". |
| M3a | Bangun Aurum jadi kode (tokens.css/Tailwind + 6 komponen TSX di `packages/shared`) + setup error tracking | 🟡 Sebagian (dicek 2026-12-19) | **Per 2026-12-25**: error tracking buatan sendiri (tanpa Sentry) disiapkan: tabel `app_errors` (dikelompokkan per app + sidik error, kolom `count`/`first_seen`/`last_seen`, migrasi `20261225_app_errors.sql`, RLS tertutup, hanya bisa ditulis Edge Function lewat RPC `report_app_error`, maks 500 kelompok baru per hari), Edge Function `app-errors` (aksi `report`, membersihkan email/nomor HP/token/query URL dan id di path sebelum disimpan, tidak menyimpan id user), dan modul `packages/shared/lib/errorReporting.ts` (`installErrorReporting(app)` + `reactRootErrorOptions` untuk `createRoot`, maks 10 laporan per halaman, error sama cuma dikirim sekali). Sudah dipasang di Studio dan Catalog; Admin, Finance, POS tinggal 2 baris di `main.tsx` masing-masing. Tabel `app_errors` + RPC diterapkan ke production dan function `app-errors` v1 di-deploy 2026-12-25 (izin Denny; RLS dicek: anon/authenticated tidak bisa baca/tulis, RPC cuma `service_role`). Lihat error: tabel `app_errors` di dashboard Supabase, urut `last_seen`. **Per 2026-12-19**: tidak berubah. Komponen `components/aurum/*` belum diimpor app mana pun (Admin, Finance, Studio, POS semua 0); Admin dan Finance masih pakai kelas `skin-*` (±4.000 dan ±570). Error tracking belum ada (tidak ada dependensi Sentry/sejenis di app mana pun). **Per 2026-12-12**: tidak berubah sejak 2026-11-20. 6 komponen `packages/shared/components/aurum/*` masih belum diimpor app manapun (Catalog pakai kelas Tailwind `aurum-*`, bukan komponennya; Admin cuma import CSS + font). Error tracking (Sentry/sejenis) belum ada di app manapun. Tokens + 6 komponen ✅: `packages/shared/styles/aurum-tokens.css` (CSS custom properties, `:root`=light/`html.dark`=dark — selector yang SAMA dipakai `features/theme/store.ts`, jadi app yang retrofit nanti tidak perlu mekanisme toggle baru) + `aurum-components.css` (porting `bundle.css` dari draft Artifact, verbatim) + `packages/shared/components/aurum/{Button,Input,Badge,Card,Modal,Stepper}.tsx` (porting dari draft Artifact "Aurum" — `Artifact({action:"list", type:"Design System"})` kalau link hilang — vanilla `createElement` jadi TSX idiomatis, props persis `index.d.ts` draftnya) + test RTL per komponen (22 test). **Sengaja TIDAK diimpor app manapun dulu** (dormant) — `packages/shared/styles/index.css` dipakai bareng 4 app lama via postcss jadi gak mau resiko efek samping sebelum retrofit beneran per-app. Ketemu 2 gap nyasar pas ngerjain ini (bukan undefined behavior, langsung dibenerin): (1) coverage `include` vitest shared cuma nangkep `.js/.jsx`, semua file `.ts` hasil M1 gak pernah dihitung coverage — dibenerin ke `.ts/.tsx` juga (nemu bonus: threshold coverage sebenarnya SUDAH gagal dari sebelum sesi ini kalau dites pakai `--coverage`, cuma `npm run test:shared` gak pernah pasang flag itu jadi gak ketauan — dicatat di §6, BUKAN diperbaiki sekarang, di luar scope Aurum); (2) `packages/shared` belum punya ambient type buat matcher `jest-dom` (`toBeInTheDocument` dkk) — `tsc --noEmit` gagal di komponen pertama yang pakai RTL+jest-dom beneran (semua test `.ts` sebelumnya cuma `renderHook`, gak pernah kena) — dibenerin lewat `packages/shared/vitest-env.d.ts` (`/// <reference types="@testing-library/jest-dom/vitest" />`). Token solid diubah dari hex ke triplet RGB spasi (`--text: 32 30 24`, bukan `--text: #201e18`) + semua usage di `aurum-components.css` dibungkus `rgb(...)` — supaya Tailwind opacity modifier (`text-aurum-text/80`) bisa jalan, sama persis pola `--skin-*` lama (lihat CLAUDE.md §7 "triplet RGB agar mendukung /opacity"); token `-soft` (sudah `rgba(...)` lengkap) & shadow tetap apa adanya. **Belum**: setup error tracking (Sentry/alternatif, lintas 5 app — keputusan & implementasi terpisah, belum disentuh). Wiring Tailwind config sudah ✅ lewat retrofit Catalog (baris di bawah). |
| — | Retrofit Catalog ke Aurum | ✅ Selesai (2026-11-20) | 12 file disentuh (~2100 baris: `ProductDetailPage.tsx`, `CatalogSlide.tsx`, `CatalogPage.tsx`, `MenuButton.tsx`, `FilterModal.tsx`, `SearchModal.tsx`, `GrosirInfoModal.tsx`, `VisitUsModal.tsx`, `PhotoLightbox.tsx`, `CatalogSkeleton.tsx`, `FavoritesPage.tsx`, `FavoriteButton.tsx`). Tailwind config Catalog diganti total: `skin.*`/`accentColors`/`statusColors` (Emerald & Gold) → `colors.aurum.*` (`rgb(var(--x) / <alpha-value>)`, baca token Aurum di `packages/shared/styles/aurum-tokens.css`), `fontFamily.headline/script/editorial` (Braise/Hallrack/TheFabricant) → `fontFamily.display/body` (Fraunces/Manrope, dimuat via Google Fonts link di `index.html`, preload font lama dihapus). `main.tsx` nambah import `aurum-tokens.css` + `aurum-components.css` (`@deera/shared/styles/index.css` tetap diimpor krn masih jadi satu-satunya sumber `@tailwind base/components/utilities` + reset global utk app ini). Pemetaan token lama→Aurum (kesepakatan user: kolaps ke token terdekat, BUKAN nambah token custom) — cuma 6 token lama yang ternyata kepakai di Catalog: `skin-page`→`aurum-bg`, `skin-text`(+opacity)→`aurum-text`, `skin-accent`(+opacity)→`aurum-accent`, `skin-accent-text`→`aurum-accent`, `skin-on-accent`→`aurum-on-accent`, `skin-bdr`(+opacity)→`aurum-border`; status "sold out"/error pakai `red-400`/`red-500` literal → `aurum-danger` (termasuk 2 titik `rgba(239,68,68,...)` glow/text-shadow ikut diganti `rgba(217,112,95,...)`, RGB dark-theme `--danger`). Literal yang SENGAJA tidak disentuh (bukan token theme): hijau WhatsApp `#25D366`, gradient promo oranye `#c2410c`/`#ea580c` + shadow-nya, scrim `bg-black/80`, gradient dekoratif `#0c0a06` di MenuButton (bukan representasi token Aurum manapun). Ketemu & dibenerin selewat jalan: 1 usage shadcn `Button` (`shared/components/ui/button.tsx`, dari M0, CSS var-nya `--primary`/`--background`/dst TIDAK PERNAH didefinisikan di mana pun di Catalog — jadi styling-nya sebenarnya selalu gagal silent, cuma "ketolong" karena `className` override-nya sendiri sudah lengkap) di `VisitUsModal.tsx` diganti `<button>` native biasa (hasil visual identik, cuma buang wrapper yang gak kepakai). Test: `MenuButton.test.jsx` py pakai `querySelector(".bg-skin-accent")` — diupdate ke `.bg-aurum-accent`. Diverifikasi visual via dev server + Playwright screenshot (modal, skeleton, menu — produk asli gak kebuka krn sandbox gak ada akses Supabase beneran): font Fraunces/Manrope kemuat, warna indigo/dark konsisten. `npm run test:shared` (491 test) + `npm run test:catalog` (356 test) + `tsc --noEmit` (catalog) semua hijau. |
| — | Audit & Optimasi: Catalog (retroaktif) | 🟡 Sebagian (2026-11-20) | Dipakai `docs/reports/audit-report.md` yang sudah ada (audit pra-rewrite) sbg basis, diverifikasi ulang titik yang masih relevan post-TS. **Dieksekusi** (low-risk, langsung jalan): (1) `isFirst` LCP bug — `model.index` gak pernah ke-set di data produk sama sekali (`CatalogModel.index?: number` field mati), jadi hero image slide pertama SELALU `loading=lazy` bukan `eager`; dibenerin jadi prop eksplisit `isFirst={index===0}` dari `CatalogPage.tsx` (pola sama kayak `isLast` yang sudah ada), `model.index`/field-nya dihapus. (2) `useHeroPreload` — hook sudah ada & ditest tapi gak pernah dipanggil; sekarang di-wire di `CatalogPage.tsx`. (3) Video produk (`ProductDetailPage.tsx`/`PhotoLightbox.tsx`) pakai `product.video` mentah sbg `src`, gak lewat transform Cloudinary apapun (beda sama semua `<img>` yg pakai `cldUrl` `f_auto,q_auto`) — ditambah `cldVideoUrl()` baru di `packages/shared/lib/cloudinary.js`, dipasang di titik `media` array dibangun. (4) Vercel header keamanan dasar (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) ditambah ke `apps/catalog/vercel.json` — CSP penuh BELUM (butuh allowlist hati-hati tiap origin pihak-ketiga: Supabase/Cloudinary/Google Fonts/GTM, resiko mematikan situs kalau salah, perlu testing terpisah). `npm run test:catalog` (356) + `test:shared` (491) + `tsc --noEmit` ijau. **⚠️ TEMUAN KRITIS, BELUM DIEKSEKUSI — butuh keputusan user**: live `pg_policies` dicek langsung (bukan cuma file migrasi checked-in) — tabel `products` punya policy `"Public read"` (`roles: public`, `qual: true`) yang BENERAN AKTIF, dan `fetchProducts()` (`packages/shared/features/products/api.ts`) masih `select("*")` — artinya `hpp` (harga pokok produk) ketembak ke SEMUA pengunjung publik Catalog lewat network request, bukan cuma risiko teoretis. Ada Edge Function `supabase/functions/products/` yang SUDAH deploy tapi BELUM ada caller manapun yang pakai (`fetchProducts()` masih manggil Supabase langsung) — jadi walau Edge Function-nya ada, masalahnya cuma pindah tempat kalau dipanggil tanpa fix kolom dulu. Desain lengkap perbaikan (2-step rollout sengaja dipisah biar aman) SUDAH ada di `docs/product/pr-plan.md` PR-007/008/009: (007) bikin view `products_public` tanpa `hpp` + policy anon baru — aman, aditif, 0 resiko; (008) Catalog pindah fetch ke view itu — medium resiko, app publik, butuh smoke test; (009) baru cabut akses anon ke tabel `products` asli — **sengaja TIDAK boleh di-merge di hari yang sama dengan (008)**, perlu masa soak 48-72 jam dulu di produksi. `stok_warna` juga punya akses anon langsung (`stok_warna_select`, `roles: anon,authenticated`) yang sebetulnya bisa dipersempit ke RPC `get_sold_out_kodes()` (PR-010), severity lebih rendah (cuma kebuka stok per lokasi, bukan cost price). **PR-007 ✅ dieksekusi (2026-11-21)**, user bilang lanjut: view `products_public` dibuat (`supabase/migrations/20261121_products_public_view.sql`), diverifikasi lewat `BEGIN; SET LOCAL ROLE anon;` (SELECT jalan, `hpp` absen). Ketemu temuan tambahan pas eksekusi (default-privileges project ini diam-diam kasih `anon`/`authenticated` hak INSERT/UPDATE/DELETE juga di view baru — lihat §6 insiden #15 utk detail lengkap & cara verifikasinya) — langsung dibenerin di migrasi terpisah sebelum dianggap selesai. **PR-008 ✅ dieksekusi (2026-11-21)** — ini yang BENERAN nutup kebocoran (PR-007 doang baru nyiapin jalan amannya, `fetchProducts()` lama masih jalan sampai PR-008 beneran mindahin caller-nya). Fetcher BARU khusus Catalog dibuat di `apps/catalog/src/shared/products/{schema,api,queries,hooks}.ts` (vertical slice lokal, BUKAN edit `packages/shared/features/products/*` — admin/pos/finance gak disentuh sama sekali, tetap butuh `hpp`), baca `products_public`, schema = `productSchema.omit({hpp:true})` dari shared (DRY, bukan define ulang). 8 titik impor di `product-catalog`/`product-detail`/`favorites` dipindah ke modul lokal ini. **Diverifikasi 2 arah**: unit test (10 test baru + `tsc --noEmit` bersih di seluruh app, gak ada sisa akses `.hpp` di kode Catalog manapun) DAN beneran jalanin dev server + inspeksi network request asli via Playwright — request REST yang terkirim browser sungguhan sekarang `/rest/v1/products_public` (bukan `/rest/v1/products` lagi). Ketemu bonus gap test-infra pas nulis test baru: `test/helpers/supabaseMock.js`'s `makeBuilder()` gak punya tipe eksplisit, `tsc --noEmit` pertama kali gagal pas dipakai dari file `.test.ts` (semua pemakai sebelumnya `.test.js`, gak pernah dicek strict) — dibenerin pakai JSDoc anotasi, gak breaking buat pemakai lama. **Belum**: PR-009 (cabut akses anon ke tabel `products` asli — **WAJIB tunggu soak 48-72 jam setelah PR-008 live di produksi dulu, JANGAN di-merge/deploy hari yang sama**), PR-010 (`stok_warna` anon access, severity lebih rendah). |
| M3 | Studio: scaffold ✅ (login jalan) + CRUD models/poses/presets + dashboard + Edge Functions + **desain otorisasi studio-publish** | ✅ Kode selesai, menunggu tes langsung | **Per 2026-12-26**: kode lama dan warna lama sudah dibersihkan. Sisa: tes di browser oleh Denny, dan file test ke TypeScript (M8). **Per 2026-12-24**: 0 `.from()` langsung lagi di `apps/studio/src`. CRUD models/poses/presets lewat `studio-{models,poses,presets}-crud` (sudah live, isi live dicek sama dengan repo). Sisanya (Riwayat, Konten, Generate, Foto Bebas, Dashboard) lewat Edge Function baru `studio-data` (v1 live sejak 24 Des, pakai login user, RLS sama seperti sebelumnya). **Per 2026-12-19**: CRUD models/poses/presets + dashboard ✅; fitur AI masuk lewat M7 (lihat baris M7). Skema tabel `ai_*` sudah masuk repo (`supabase/migrations/20261212_studio_ai_tables_baseline.sql`, §6 #17). Masih 33 `.from()` langsung di `apps/studio/src` (pola deferred §6.10). `studio-publish` live (versi 4) tapi belum dites end-to-end oleh Denny. **Per 2026-12-12**: `apps/studio` = porting `deera-dev/deerastudio` (repo itu nanti dihapus, semua ke deeraindonesia). Ada: `auth`, `dashboard`, `models`, `poses`, `presets` (TS, TanStack Router, Tailwind v4). Fitur AI (generate/history/content) belum ada sama sekali → M7. Masih 18 panggilan `supabase.from()` langsung ke tabel `ai_*`. **Tabel `ai_*` (`ai_models`, `ai_poses`, `ai_background_presets`, `ai_accessory_presets`, `ai_generation_sets`, `ai_generations`, `ai_cost_log`, dst) TIDAK punya file migrasi di `supabase/migrations/`** — cuma ada di DB live (dibuat waktu masih repo deerastudio). Lihat §6 #17. `studio-publish` belum dites end-to-end. CRUD models/poses/presets ✅ (2026-11-19): `studio-{models,poses,presets}-crud` Edge Functions di-deploy (forward JWT caller, RLS `authenticated_full_access`), vertical slice lengkap (schema/api/queries/hooks/components) + 136 test + route wiring + AppShell nav. **Otorisasi studio-publish ✅ (2026-11-19)**: `studio-publish` Edge Function di-deploy + 3 secret Cloudinary sudah diisi user manual, lihat §6.2 (resolved) untuk desain lengkapnya. Masih belum dites end-to-end (nunggu M7 atau tes manual). Client masih panggil `supabase.from()` langsung di CRUD models/poses/presets (pola deferred sama kayak M1/M2, lihat §6.10). **Belum**: dashboard generate/history/content (M7), halaman generate yang benar-benar memanggil `studio-publish` (juga M7 — function-nya sudah ada tapi belum ada caller). |
| M4 | Admin (24 fitur) → TS + Edge Functions + Aurum | ✅ Semua halaman lewat Edge Function (di-deploy 2026-12-26), menunggu tes langsung | **Update 2026-12-26 (Laporan)**: halaman Laporan juga sudah lewat server lewat Edge Function baru `admin-laporan` (#411 kode, #415 peralihan; v1 di-deploy 2026-12-26 dengan izin Denny, tanpa perubahan database). Isinya Dasbor/analytics (juga Beranda), Riwayat Perubahan, Notifikasi, Pengunjung Katalog, Laporan BEP dan Laporan Keuangan. Dengan ini semua halaman Admin lewat server, kecuali yang memang sengaja dibiarkan langsung: langganan Realtime (Produk, Hitung Stok), `push_subscriptions` (dipakai bersama POS) dan `logHistory` (RPC `log_history`, dipanggil banyak fitur). Keputusan lama "file test Admin tetap `.js/.jsx`" sudah tidak berlaku, lihat M8. **Update 2026-12-26 (server)**: kode Edge Function untuk Produk & Stok, Produksi dan CMT sudah masuk `refactor`: `admin-stok` (#347, baru), `produk-crud` (#351, aksi baca + koreksi stok), `stok-opname-crud` (#352, aksi baca + tandai sudah dihitung), `admin-produksi` (#360, baru: HPP, Batch, Bahan, Jahit, Sampel), `admin-cmt` (#367, baru). Semua jalan dengan login pengguna (RLS tetap berlaku), riwayat dicatat lewat RPC `log_history`, nama pencatat diambil dari login di server. Tidak ada migrasi. Kelima function sudah di-deploy ke production 2026-12-26 dengan izin Denny, dan halaman Admin sudah dialihkan: stok #383, produk #389, hitung stok #394, produksi #398, CMT #399. Jahitan yang sudah diterima tim jahit sendiri tidak bisa lagi dikirim ke CMT (#401, dicek di `admin-cmt`, keputusan Denny). Transfer sudah lewat function `transfers` shared. Yang tetap di browser: langganan Realtime (Produk, Hitung Stok) dan `push_subscriptions` (dipakai bersama POS). Halaman Tahap 5 (analytics, history, notifikasi, trafik-katalog, laporan) dikerjakan sesi lain. **Update 2026-12-24**: keputusan Denny: file test Admin TETAP `.js/.jsx` (dibahas lagi di M8); Aurum Admin dikerjakan bareng rencana UX `docs/product/ux-admin-plan.md` per kelompok halaman. Tahap 0 (fondasi) ✅: komponen bersama baru di `packages/shared/components/aurum/` (`AppShell`, `PageHeader`, `Tabs`, `FilterBar`, `PeriodPicker` + `periodRange`, `ConfirmDialog` dengan opsi ketik-untuk-konfirmasi, `StatusBadge`, `EmptyState`/`ErrorState`, `Badge` status `neutral`), `packages/shared/lib/friendlyError.ts` (pesan error ramah, detail ke `console.error`), daftar istilah + penjelasan untuk tombol "?" (sekarang `packages/shared/lib/istilah.ts`, dipakai semua app, berisi istilah Admin, POS, Finance, Studio dan Catalog dari `docs/product/ux-*-plan.md`; ikon semua app memakai `lucide-react`). Komponen baru memakai kelas Tailwind `aurum-*`, jadi hanya jalan di app yang Tailwind-nya punya warna `aurum` (Admin, Finance, Catalog). Token warna dan font Aurum sudah ada di Admin dari sebelumnya. Belum dipakai halaman mana pun. **Per 2026-12-19**: PR #140 dan #143 sudah merge (0 file `.js` sumber, 338 `.ts/.tsx`, TanStack Router, `react-router-dom` sudah hilang dari admin). Tidak berubah sejak 12 Des: Edge Function baru `produk-crud` + `stok-opname-crud` (3 `functions.invoke`), sisanya ±107 `.from()` + ±58 `.rpc()` langsung dari browser; 0 komponen Aurum, ±4.000 kelas `skin-*`; 237 file test masih `.js/.jsx`; keputusan test TS dan pemetaan token Aurum masih menunggu Denny. **Update sore 2026-12-12 (sesi refactor)**: sisa (5) ✅ barrel `index.js` + `classNames.js` → `.ts` (PR #140, merged) — `apps/admin/src` 0 file `.js` non-test. Sisa (2) ✅ TanStack Router (PR #143): `src/router.tsx` code-based, path sama, `react-router-dom` dihapus dari admin, test pakai helper `src/shared/testing/TestRouter.tsx`; plus code-splitting per halaman (JS awal 2.776 kB → 611 kB, gzip 787 → 181 kB). Sisa (6) 🟡 audit 7 Prinsip UX: `docs/reports/ux-audit-m4-admin.md` (57 tombol ikon diberi `aria-label`; sisa 17 elemen non-button bisa diklik + 9 pesan error mentah, nunggu persetujuan kalimat). Sisa (4) test TS **nunggu keputusan Denny**: uji coba 1 fitur = 86 error strict (±2.500 total) — opsi strict penuh / tsconfig test longgar / test lama tetap JS. Sisa (3) Aurum **nunggu keputusan Denny** soal pemetaan token Admin (jauh lebih banyak dari 6 token Catalog) + font. Sisa (1) Edge Function butuh deploy ke production — ditahan sampai ada backup DB. **Per 2026-12-12 (pagi)**: **Konversi TS SELESAI** — 305 file `.ts/.tsx`, sisa `.js` cuma 24 barrel `features/*/index.js` + `analytics/components/shared/classNames.js`, 0 `@ts-nocheck`. Urutan kerjanya: lapisan data 24 fitur (2026-11-21), lalu komponen: produk + wiring CSS/font Aurum + auth/cetak-label/notifikasi/pindah-stok-lokasi/trafik-katalog/calon-customer/pasar-restock/pelanggan/buku-potongan/history/pengiriman/blast (2026-11-28), lalu ngorder-jadwal/stok-opname/cmt/analytics/produksi-jahit/ngorder/produksi-sampel/produksi-hpp/produksi-bahan + `ProduksiLayout`/transfer/produksi-record/`App.tsx`/`main.tsx`/shared components (2026-12-05, digabung dari `claude/zen-carson-yy4twu` + `claude/refactor-continuation-tes035`). **Sisa M4**: (1) Edge Function — baru `produk-crud` & `stok-opname-crud` (3 `functions.invoke`), sisanya ±92 `.from()` + ±57 `.rpc()` langsung dari browser; (2) TanStack Router — masih `react-router-dom` v7; (3) Aurum — 0 kelas `aurum-*` di komponen, masih ±3.800 kelas `skin-*`; (4) 229 file test masih `.js/.jsx`; (5) barrel `index.js` → `.ts`; (6) cek 7 Prinsip UX per halaman belum tercatat. Catatan di bawah ini riwayat per 2026-11-21 (kalimat "18 file komponen belum dikonversi" sudah tidak berlaku). App terbesar (±7x Catalog). Audit ✅ (2026-11-19, `docs/reports/audit-report-m4-admin.md`) + 3 temuan dieksekusi (3 dead hook dihapus, 6 RLS policy dobel dihapus, sinkron 2-arah `toko_kunjungan`↔checklist trip `ngorder-jadwal`). **Pertama kali Edge Function dites beneran dari browser asli (2026-11-19)** sebelum porting mulai — lihat §6.10 (resolved). Porting kode: **produk** (`produk-crud` Edge Function + RPC atomik `save_product`/`delete_product_cascade`, ✅), **stok-opname** (`stok-opname-crud` + RPC `save_stok_opname`, ✅), **pindah-stok-lokasi** (`move_stok_lokasi` identitas dari `auth.uid()`, ✅ — lihat insiden #12), **transfer** (`approve_transfer` identitas dari `auth.uid()`, ✅), **buku-potongan** (dicek, sudah atomik dari sananya, tidak ada perubahan), **produksi-bahan** (RPC `merge_bahan_dupe_group`, ✅), **produksi-hpp** (RPC `save_hpp_template`/`save_hpp_config_value`, ✅), **produksi-record** (RPC `create_produksi_batch`/`update_produksi_batch` + `deleteBatchAndProduct` delegasi ke `delete_product_cascade`, ✅ — lihat insiden #13), **produksi-jahit** (dicek, sudah atomik dari sananya — single-table writes + unique constraint lindungi race dedup kartu, tidak ada perubahan), **cmt** (RPC `create_kirim_cmt_jahit`/`setor_kirim_cmt_jahit`/`batal_kirim_cmt_jahit`/`create_setoran_full`/`create_cmt_full_kirim`, ✅), **produksi-sampel** (RPC `save_batch_decisions_sampel`/`create_sampel_planning`/`approve_sampel_repeat`/`reorder_sampel_planning`, ✅). Cluster field-sales (ngorder-jadwal, blast, ngorder) ✅ (2026-11-20): **ngorder-jadwal** (RPC `create_ngorder_trip` identitas `auth.uid()` + `mark_toko_visited_in_active_trips` — loop per-trip jadi 1 UPDATE atomik pakai `jsonb_agg`/`CASE WHEN`), **blast** (RPC `create_blast_campaign` — insert campaign+target dalam 1 transaksi), **ngorder** (RPC `create_kiriman`, `add_rencana_kunjungan` — bulk insert `ON CONFLICT ... WHERE aktif DO NOTHING` ganti loop try/catch per-row, `remove_rencana_kunjungan`, `update_kunjungan` — port logic conditional patch pakai `jsonb ? 'key'`, `create_kunjungan_selesai`); **pasar-restock**, **pelanggan**, **calon-customer** dicek, sudah atomik/tanpa identitas client-supplied dari sananya, tidak ada perubahan. Cluster terakhir ✅ (2026-11-20): **pengiriman** (RPC `create_pengiriman`/`update_pengiriman` — `resolvePelangganLink` [insert/update pelanggan] + insert/update pengiriman jadi 1 transaksi, `created_by`/`created_by_name` dulu dari `useAuth()` client sekarang dari `auth.uid()`; `generatePengirimanNo()` JS dihapus, nomor dibuat di SQL), **history** (`logHistory()` — insert `product_history` langsung dari client dgn `user_email`/`user_name` dari `getCurrentUser()` diganti RPC `log_history` berindentitas `auth.uid()`, signature JS tetap sama jadi 7+ caller lain — produksi-bahan/hpp/record/jahit, cmt, produksi-sampel — gak perlu disentuh); **analytics**, **trafik-katalog**, **notifikasi**, **cetak-label**, **auth** dicek (semua read-only atau identitas sudah dari `auth.jwt()`/Supabase Auth, bukan RPC baru), tidak ada perubahan. **Audit atomicity/identity utk ke-24 fitur admin SELESAI.** Semua RPC ditest langsung di DB production (BEGIN/ROLLBACK, bukan cuma lolos compile) sebelum dianggap selesai — **tapi lihat insiden #14**: mengubah signature RPC yang SUDAH ada sebelum sesi ini (bukan RPC baru) butuh compat shim kalau frontend production (`main`, belum merge) masih manggil shape lama; `approve_transfer`/`move_stok_lokasi` sempat kena, sudah diperbaiki. **Belum** (ini yang bikin M4 belum bisa ditandai ✅ Selesai): konversi TS penuh (masih `.js`/`.jsx`), pembungkusan tiap write jadi Edge Function beneran (baru `produk-crud`/`stok-opname-crud` — sisanya masih client manggil `supabase.rpc()` langsung, belum lewat Edge Function), TanStack Router, Aurum. **Konversi penuh dimulai (2026-11-21)**, user pilih ini dibanding lanjut M3/M3a: tooling TS di-bootstrap utk app admin (`tsconfig.json` + `typescript`/`zod`/`@types/react(-dom)` + script `typecheck`, pola sama persis kayak Catalog M0/M2 — aditif, `.jsx` lama tetap jalan tanpa diubah). **produk** (fitur terbesar, ±10.500 baris termasuk test, dipilih jadi "pattern-setter" sesuai urutan di §3) — **lapisan data SELESAI**: `api.js→.ts`, `queries.js→.ts`, `store.js→.ts`, `hooks.js→.ts`, `utils.js→.ts`, `usePushNotification.js→.ts` + `schema.ts` baru (Zod utk payload `save`/`delete` yang lewat Edge Function `produk-crud` — sudah dipanggil via `supabase.functions.invoke` dari sebelumnya, bukan baru; RPC baca-saja/analytics pakai TS interface biasa, bukan Zod runtime, demi proporsi — lihat alasannya di commit). Perilaku SAMA PERSIS (tidak ada perubahan test sama sekali, 444 test fitur ini + 3435 test admin keseluruhan tetap hijau tanpa modifikasi). **Belum** (ini porsi PALING BESAR dari fitur ini, sengaja ditunda ke giliran berikutnya): 18 file komponen (`AdminPage.jsx` 495 baris, `ProductDetailModal.jsx` 582 baris, `ProductForm.jsx` 426 baris, dst — ±6.500 baris) belum dikonversi `.tsx`, belum ada swap ke komponen Aurum (Button/Card/Modal/Badge/Stepper) sama sekali, TanStack Router juga belum disentuh (itu perubahan app-wide, sengaja ditunda sampai SEBAGIAN BESAR/semua fitur beres dulu — ganti shell routing duluan sebelum semua halaman jalan benar di TS cuma nambah risiko, bukan best practice). Pola lapisan-data produk ini jadi TEMPLATE utk 22 fitur admin sisanya. |
| M5 | Finance → TS + Edge Functions + Aurum | ✅ Kode selesai, menunggu tes langsung | **Per 2026-12-26**: semua data Finance sudah lewat server (0 baca-tulis tabel langsung), tidak ada warna lama, 1256 test lulus. Sisa: tes di browser oleh Denny. **Per 2026-12-19**: dimulai 2026-12-12 (audit `docs/reports/audit-report-m5-finance.md`). TS penuh (91 file `.ts/.tsx`, 0 `.js` sumber), TanStack Router (`src/router.tsx`, `react-router-dom` sudah hilang), 0 `window.confirm` (modal konfirmasi sendiri, PR #162), pesan error bahasa Indonesia (PR #165). Edge Function `finance-config` (tarif, PR #167), `finance-pettycash` (PR #169), `finance-karyawan` (PR #171) ada di repo lengkap dengan test Deno, tapi **belum di-deploy** (tidak ada di daftar fungsi live) dan halaman Pengaturan/Petty Cash/Karyawan masih baca-tulis tabel langsung (total ±96 `.from()` + 2 `.rpc()`), lihat §6 #20. RPC kasbon atomik: PR #173 (terbuka, belum diterapkan ke DB). File RPC gajian: menurut laporan sesi Finance sudah disiapkan, tapi belum ada di branch GitHub mana pun saat dicek. Belum: kasbon dan gajian ke RPC/Edge Function, Aurum (0 komponen, ±570 kelas `skin-*`), 83 file test masih `.js/.jsx`. **Per 2026-12-12**: belum disentuh — 82 file sumber `.js/.jsx`, 0 TS, `react-router-dom`, ±96 `.from()` langsung. Audit dulu |
| M6 | POS (risiko tertinggi, offline-sync) → TS + Edge Functions + Aurum + verifikasi hari pasar beneran | 🟡 Dimulai 2026-12-24 | **Per 2026-12-26 (server)**: data POS di luar inti offline sekarang lewat Edge Function: `pos-laporan` (Laporan Pasar, BEP, biaya pasar, #357), `pos-pelanggan` (riwayat pelanggan, tambah/ubah/hapus + catatan riwayat di server, #363; tambah/ubah/hapus saat offline tetap ke Dexie saja), `pos-keep`, `pos-riwayat`, `pos-foto` (#366). Yang tetap langsung ke Supabase: `lib/sync.ts`, `hooks/useProducts.ts`, `features/penjualan` (RPC atomik #206) dan langganan notifikasi `usePushSubscription` (tabel `push_subscriptions` masih menunggu aturan peran, lihat audit RLS). Fungsi `pos-*` belum dipasang di server produksi; menunggu izin Denny. **Per 2026-12-25**: rencana UX POS (`docs/product/ux-pos-plan.md`) tahap 0-5 sudah masuk `refactor` (#240, #246, #249, #252, #255, #258, #261, #266): menu Kasir/Penjualan/Pelanggan/Laporan, header lokasi + status data, tombol profil (Riwayat Perubahan, Pengaturan Printer), HPP tidak tampil di Kasir, halaman Penjualan dengan satu detail transaksi, Laporan dengan tab biasa. Sisa: Keuangan dan BEP pindah ke Admin › Laporan (`LaporanBep` masih jendela sendiri), uji di hari pasar. Token `skin-*` sudah dihapus dari `apps/pos/tailwind.config.js` (#323, 26 Des) setelah komponen bersama pindah ke Aurum (#319). **Per 2026-12-24**: audit di `docs/reports/audit-report-m6-pos.md` (temuan utama: stok server bisa tidak berkurang kalau RPC stok gagal setelah insert `sales`, butuh RPC atomik + persetujuan Denny). TS sudah di-bootstrap (`apps/pos/tsconfig.json`, `npm run typecheck --workspace=apps/pos`); data layer `riwayat`, `keep`, `foto-cantik` sudah `.ts`, komponen `riwayat` dan `keep` sudah `.tsx`; fitur `kasir` (store, hooks, komponen, halaman) dan `shared/lib/salesUtils` sudah TS; komponen bersama (`AppHeader`, `LoginScreen`, `NotificationGate`, `PosBottomNav`, `SyncErrorModal`) dan hook notifikasi/push sudah TS; fitur `pelanggan`, `surat-jalan` dan `shared/lib/returUtils` sudah TS (setelah sync master 24 Des); seluruh fitur `laporan` sudah TS, dan panggilan Supabase di `LaporanBep`/`LaporanRingkasan`/`LaporanPasar` pindah ke `features/laporan/api.ts` (audit 2.2); struk (`Struk`, `StrukContent`), hook printer `useTsplPrinter`, `FotoCantikModal`, `App` dan `main` sudah TS (pengaturan printer masih `localStorage` manual, audit 2.4); inti offline (`lib/db.ts`, `lib/sync.ts`, `hooks/useProducts.ts`) dan `features/penjualan` sudah TS tanpa ubah logika, mengikuti cara simpan baru #206 (`create/update/delete_sale_with_stok`); satu-satunya file JS tersisa `src/stubs/iconv-lite.js` (alias Vite). CLAUDE.md masih menyebut nama file lama `.js`; routing POS pindah dari `react-router-dom` ke TanStack Router (`src/router.tsx`, code-based, tanpa lazy load supaya halaman tetap terbuka saat offline; lokasi pasar dan kunci Laporan dioper lewat `shared/posShell.ts`); temuan stok tidak berkurang sudah diperbaiki di master (#206); tipe Dexie sekarang langsung di `lib/db.ts`. Tailwind POS sekarang memindai `.ts/.tsx`. Tampilan Aurum: semua layar POS pakai kelas `aurum-*` dan komponen bersama `@deera/shared/components/aurum` (Tabs, EmptyState, ErrorState, ConfirmDialog di Riwayat/Pelanggan), huruf Fraunces/Manrope dibundel lewat `@fontsource` (tetap tampil saat offline), huruf lama dan preload font dihapus, warna grafik Laporan dari `shared/lib/aurumColors.ts` (PR #228, #229, #233 + PR terakhir). Token `skin-*` masih ada di `apps/pos/tailwind.config.js` karena komponen bersama (`ToastContainer`, `BackToTop`, `LogoutConfirmModal`, `PasswordInput`) dan `THEME` di `packages/shared/lib/themeColors` masih memakai `skin-*`; dihapus setelah komponen bersama pindah ke Aurum. File POS yang berubah di `master` sejak sync 19 Des (`laporan`, `pelanggan`, `penjualan`, `StrukContent`, `surat-jalan`) ditahan sampai sync berikutnya. **Per 2026-12-19**: belum disentuh — 85 file sumber `.js/.jsx`, 0 TS, `react-router-dom`, 33 `.from()` langsung. `master` menambah fix POS sejak 12 Des (anti transaksi dobel `client_ref` #160, retry gagal sync #161, fix upsert gagal sync #170) yang belum masuk `refactor` (§6 #19). **Per 2026-12-12**: belum disentuh — 84 file sumber `.js/.jsx`, 0 TS, `react-router-dom`. Master masih aktif ubah POS (mis. fix bayar dobel 2026-12-11) — tiap sync master wajib ikut diporting. Audit dulu |
| M7 | Studio bagian AI (generate/history/content studio, 23 API routes) → Edge Functions + Aurum | ✅ Kode selesai, menunggu tes langsung | **Per 2026-12-26**: kode selesai. Sisa: tes di browser oleh Denny, secret Meta untuk publish ke Instagram, dan file test ke TypeScript (M8). **Per 2026-12-19**: dimulai 2026-12-12 (audit + tabel status porting di `docs/reports/audit-report-m7-studio.md` §4). Fitur `content`, `freeform`, `generate`, `history` ada; PR #164, #166, #168, #172 sudah merge. Live di produksi: `studio-ai-image`, `studio-ai-text`, `studio-ai-freeform`, `studio-ai-video`, `studio-content-publish`, `studio-fal-account`, `studio-publish`, dan `studio-template` (kolase, poster, lineup warna; di-deploy 19 Des setelah PR #172). Publish ke Instagram menunggu secret Meta. Cost-cap fal.ai diputuskan tidak perlu (audit M7 §3 poin 3). Belum: tes end-to-end oleh Denny, Aurum, 63 file test `.js/.jsx`. **Per 2026-12-12**: belum ada kode generate/history/content di `apps/studio`. Sebelum mulai: migrasi tabel `ai_*` ke repo (§6 #17). Audit dulu + tambahkan cost-cap fal.ai |
| M8 | Beres-beres akhir — E2E semua app (termasuk ALUR LINTAS APP, bukan cuma per-app), hapus kode jalur lama, sapu bersih Aurum | 🟡 Dokumen, test TS dan sebagian hapus kode lama selesai; E2E lintas app mulai | **Update sore 2026-12-26**: file test semua app sudah TypeScript (Catalog #397, Studio #400, Finance #402, shared #403, POS #405, Admin #406, #407, #410, #412, #414). Yang masih `.js/.jsx` hanya file test gambar/PDF (surat jalan, share card, cetak label, kartu jahit, WO) yang sedang dikerjakan sesi lain, plus beberapa test di luar `src` (`apps/catalog/middleware.test.js`, `apps/admin/api/*.test.js`). Kode lama yang tidak terpakai setelah pindah ke server sebagian sudah dihapus (#408, #409, #413). Di Admin tidak ada lagi kelas `skin-*`. Berikutnya: tes alur lintas app di Supabase lokal (produksi → stok → transfer → POS → retur/keep → Laporan Admin dan Finance). **Per 2026-12-26**: dokumen dirapikan: indeks `docs/README.md` (memuat `docs/reference/` + audit M4-M7), `README.md`, `DEPLOYMENT.md` (#332) dan badan `CLAUDE.md` (#335) sekarang menggambarkan 5 app, TS, TanStack Router, Biome, Aurum. `docs/architecture/architecture.md` diberi catatan status (bagian yang masih berlaku: 9-10 dan 11.3-11.6; sisanya sejarah). Komponen bersama `packages/shared/components` sudah Aurum (#319); token `skin-*` sudah dihapus dari Tailwind Finance dan POS (#323); di Admin `skin-*` hanya tersisa di halaman Tahap 4/5 (analytics, blast, history, ngorder, notifikasi, trafik-katalog) — variabel `--skin-*` di `packages/shared/styles/index.css`, `rounded.css` dan `accentColors` di `tailwind.status.js` dihapus setelah itu. `packages/shared/coverage` tidak lagi di-commit (`coverage/` di `.gitignore`); folder coverage di `apps/*` masih ter-commit. E2E belum mulai. **Per 2026-12-19**: belum mulai; daftar dokumen yang perlu dirapikan di bawah masih berlaku. **Per 2026-12-12**: termasuk merapikan dokumen yang masih stack lama atau belum kenal Studio: `README.md`, `DEPLOYMENT.md`, `docs/architecture/architecture.md`, badan `CLAUDE.md`; index `docs/README.md` belum memuat `docs/reference/` & `docs/reports/audit-report-m4-admin.md`. |
| M-later | Tailwind v3 → v4 untuk 4 app lama sekaligus | ⏸️ Ditunda (sengaja) | `packages/shared/styles/index.css` dipakai bareng via postcss — gak bisa upgrade 1 app doang. Studio sudah v4 dari awal (gak numpang stylesheet shared, jadi gak kena batasan ini). |
| — | Sync pass: merge `origin/master` ke branch rewrite | ✅ Selesai (2026-11-19) | Komit `cda9577`. Porting: catalog geo-tracking (`/api/track`), fix password-lowercase di `shared/features/auth`, kolom `ngorder` di `shared/features/stok` (schema.ts/api.ts + test), retirement fitur komentar/mention sampel (2 Edge Function + `CommentThread`). Sisanya (~125 file, admin/pos/finance) cuma noise format Biome vs kerja nyata master — diambil versi master apa adanya. Lihat §6.11 soal 2 Edge Function mati yang masih ACTIVE di Supabase. Semua 5 test suite (6563 test) + `tsc --noEmit` (catalog/studio/shared) hijau. |
| — | Sync pass kedua: merge `master` ke `refactor` | ✅ Selesai 2026-12-12 | Sejak sync pass 2026-11-19 (merge-base `c713a7b`), `master` maju 66 komit yang belum ada di `ccr-b3239b68-srnmjs` (a.l. transfer tanpa warna + campuran, sold out permanen, batch multi-bahan + auto-seed HPP, redesign stok opname, surat jalan CMT, fix bayar dobel POS). Branch `refactor` dibuat ulang dari `ccr-b3239b68-srnmjs` lalu `master` di-merge (±56 file konflik diselesaikan) dan di-push sebagai `c63b6e92`; histori lama Juli (`362ab3b`, sudah masuk `master`) diganti. Aturan ke depan (user, 2026-12-12): `refactor` = basis semua kerja rewrite; tiap Sabtu `master` di-merge ke `refactor`; `refactor` baru di-merge ke `master` kalau 100% selesai. |
| — | Sync pass ketiga: merge `master` ke `refactor` | 🔲 Belum (dicek 2026-12-19) | `refactor` tertinggal 36 komit dari `master` sejak sync 12 Des, a.l. workflow backup DB + pin Supabase CLI (#163), tombol back HP tutup modal, kasbon vendor CMT + invoice CMT (#155–#158), fix POS dobel dan gagal sync (#160, #161, #170), fix tanggal Finance (#151). Lihat §6 #19. |
| — | Sync pass 28 Des: merge `master` ke `refactor` | ✅ Selesai 2026-12-28 | 12 komit `master` sejak `cc042533`. Yang benar-benar baru di `refactor`: SEO Catalog (#458: judul grosir, halaman lapak `/pasar/$slug`, HTML crawler, sitemap) dan harga disembunyikan dari Google (#459). Skema produk Catalog tidak lagi mewajibkan `harga`, karena view `products_public` di production tidak mengirim harga sejak 27 Des (`20261227_products_public_tanpa_harga.sql`). Kirim CMT (#381 = #401), setoran CMT di QC (#393 = #396), tanggal lokal POS (#378) dan stok tercatat (#466 = #465) sudah ada di `refactor`, jadi versi `refactor` yang dipakai. |
| — | Pencarian segalanya (Admin, POS, Finance) | ✅ Kode selesai 2026-12-28, menunggu tes langsung | Satu kotak cari (`Ctrl K`, `/`, atau ikon cari) untuk halaman, fitur, produk dan data. Bagian bersama: `packages/shared/features/search` + `components/search`; isi per app: `apps/*/src/features/search` (`places.ts` = daftar halaman dan fitur, tambah di sini kalau ada halaman baru). Admin dan POS memakai Edge Function baru `search` (hanya baca, login user, RLS berlaku, **belum di-deploy**; tanpa migrasi). Finance mencari dari datanya sendiri. POS tetap mencari produk, pelanggan dan transaksi di HP tanpa internet. Hasil yang dipilih dikirim ke halaman lewat `useSearchTarget`. Studio belum punya. Dites dengan database lokal, belum dari browser. |
| — | Nama produk dihapus, cukup kode | 🔄 Kode selesai, kolom database menunggu go-live | Per 2026-12-28 (permintaan Denny): semua app dan edge function tidak lagi membaca atau menulis nama produk. Kolomnya tetap ada selama app `master` masih memakainya. Urutan SQL dan deploy ada di `DEPLOYMENT.md` §7. |

**Kewajiban tetap tiap milestone (bukan item sekali-jalan):**
- Audit & Optimasi DULU sebelum porting kode (cari fitur/tabel/function yang tumpang-tindih, mati, atau bisa lebih baik — laporkan ke user sebelum eksekusi, JANGAN hapus apapun tanpa konfirmasi eksplisit).
- Setiap Edge Function baru WAJIB ada test (Deno), bukan cuma deploy+typecheck.
- Update bagian "Status Milestone" di file ini + bagian relevan `CLAUDE.md` SEBELUM pindah ke milestone berikutnya.
- Jangan flip Edge Function dari sisi client tanpa verifikasi HTTP beneran (sandbox dev biasanya gak punya akses network keluar ke Edge Function — perlu browser/Vercel preview asli).
- Komponen reuse via `packages/shared` — jangan reimplementasi Button/Input/dll per app.
- Tanpa komentar kode kecuali 1 baris pendek buat alasan yang gak kelihatan dari kodenya (aturan lama, tetap berlaku).
- Tiap halaman yang di-migrasi dicek terhadap 7 Prinsip UX/Produk (`CLAUDE.md`) sebelum dianggap selesai — bukan cuma lulus typecheck/test.

## 3. Kenapa urutannya begini

Catalog dulu (paling kecil, publik, tanpa auth, tanpa data kritis) buat
buktiin konvensi baru (TS strict, Biome, Zod-env, Edge Function pattern)
di tempat paling murah kalau salah. Studio paralel setelah M1 (beda
codebase, gak gantung ke admin/pos/finance, ngetes BFF pattern di kasus
kedua yang beda — orkestrasi API eksternal berat, bukan cuma CRUD).
Admin (besar tapi cuma online, gak ada offline-sync) → Finance (lebih
kecil, tapi uang gaji — salah dikit ketahuan langsung) → POS TERAKHIR
karena satu-satunya yang punya masalah arsitektur offline/Dexie, jadi
pola Edge Function-nya udah kebukti 2x duluan sebelum dipertaruhkan ke
sistem kasir harian.

## 4. Aurum (design system)

Dibuat sebagai Artifact (type "Design System") di akun claude.ai yang
sama — cari lewat `Artifact({action:"list", type:"Design System"})` kalau
link-nya hilang. Isinya: token warna (2 tema: `dark` jadi wajah utama
Catalog & Studio, `light` default Admin/POS/Finance), tipografi (Fraunces
+ Manrope), spacing/radius/shadow, 6 komponen dasar (Button, Input,
Badge, Card, Modal, Stepper) lengkap kode React + panduan pakai.

Keputusan penting yang JANGAN diulang tanya/debat lagi:
- **Accent BUKAN emas/coklat** — sempat gold (`#C9A769`/`#8C6A2C`), diganti
  ke **indigo** (`#8B8FF0` gelap / `#4549B8` terang) karena kerasa lebih
  "blend in"/futuristik di permukaan gelap. Nama sistemnya tetap "Aurum"
  (artinya emas dalam bahasa Latin) walau warnanya udah bukan emas —
  historis, bukan salah ketik.
- **Gak ada token warna terpisah buat "AI lagi proses"** — dulu ada `info`
  (biru-lavender), dihapus. Status "processing" sekarang pakai `accent`
  yang sama + animasi pulse (motion yang bedain "lagi jalan" vs "statis"),
  bukan warna kedua.
- `dark` = wajah utama Catalog & Studio (dibuka default gelap). `light` =
  default Admin/POS/Finance (kasir baca HP siang hari di pasar, bukan
  dipaksa kaca gelap).
- Semua kontras warna sudah dicek manual WCAG (≥4.5:1 teks, ≥3:1
  border/focus-ring) di KEDUA tema — kalau mau ganti warna token manapun,
  cek ulang kontrasnya, jangan asal ganti hex.
- Komponennya nanti jadi kode ASLI di `packages/shared` (task M3a) — artifact
  Design System itu cuma working draft/preview, bukan sumber kebenaran
  produksi setelah M3a selesai.

## 5. Keputusan arsitektur lain yang sudah final (jangan dibahas ulang)

- **BE sendiri vs Supabase**: TETAP Supabase. Edge Functions = backend
  kita sendiri (sudah ada 14+ function). Biaya di skala ini kecil (~$25/bln
  Pro), ganti infra = risiko besar buat sistem yang jalan tiap hari tanpa
  manfaat sepadan. Jangan diusulkan ulang kecuali skala bisnis berubah
  drastis (jutaan user).
- **Tailwind v3→v4 untuk 4 app lama**: ditunda sengaja (lihat tabel di
  atas), bukan kelupaan.
- **Studio pakai Tailwind v4 sendiri**: boleh beda dari 4 app lama karena
  CSS-nya gak numpang `packages/shared/styles/index.css`.

## 6. Risiko & temuan yang BELUM beres (per 2026-11-08, ditambah s.d. 2026-12-19)

Urut dari paling penting:

1. 🟡 **Per 2026-12-19: backup harian SUDAH ada** — workflow `.github/workflows/db-backup.yml` di `master` (backup terenkripsi tiap malam 02:00 WIB, versi Supabase CLI dipin di PR #163 setelah run 14 dan 17 Des gagal). Hasil run tidak dicek di sini. Plan Supabase belum dicek ulang (kalau masih Free, tetap tanpa point-in-time-recovery). Catatan asli: **Supabase project masih plan FREE** (`organization.plan: "free"`,
   dicek via MCP `get_organization`) — **TIDAK ADA backup otomatis, tidak
   ada point-in-time-recovery**, sama sekali, untuk database yang dipakai
   bisnis tiap hari (sales, payroll, stok) sejak Mei 2026. User belum bisa
   upgrade ke Pro ($25/bln) karena alasan budget (per 2026-11-08). **Mitigasi
   sementara yang belum dikerjakan**: backup manual terjadwal (mis. GitHub
   Action yang jalanin `pg_dump` via connection string Supabase, simpan
   hasilnya di tempat AMAN — JANGAN commit ke repo publik, isinya data
   pelanggan/payroll). Tawarkan ini ke user kalau sesi mendatang belum ada
   progress soal backup.
2. ✅ **RESOLVED (2026-11-19)** — ~~Studio→`products` punya celah otorisasi
   nyata~~: route publish lama (di
   `deerastudio/app/api/generation-sets/[id]/publish/route.ts`) nulis pakai
   service-role key (bypass RLS total) TANPA cek otorisasi sendiri — cuma
   "kebetulan" lolos kalau baca tabel lain (`ai_generation_sets`) duluan
   berhasil. Didesain ulang jadi `supabase/functions/studio-publish/index.ts`
   (dideploy, ACTIVE):
   - **Dicek ulang `pg_policies` LIVE dulu** (bukan cuma baca migrasi lama) —
     ternyata `products` SUDAH punya policy authenticated (SELECT/INSERT/
     UPDATE/DELETE, `qual: true`), sama longgarnya dengan
     `authenticated_full_access` di `ai_generation_sets`/`ai_generations`,
     dan `product_history` sudah authenticated-insert juga. Jadi **service-role
     TIDAK PERLU SAMA SEKALI** — function forward JWT caller apa adanya (pola
     sama kayak `studio-{models,poses,presets}-crud`), zero privilege
     escalation. Gerbang otorisasinya: `verify_jwt: true` di platform (semua
     Edge Function di repo ini pakai ini) + RLS Postgres di tiap tabel.
   - Ditambah cek eksplisit `supabase.auth.getUser()` di awal function (dulu
     TIDAK ADA — cuma "kebetulan lolos"), dipakai juga buat audit log.
   - **Perbaikan data-integrity ikutan**: query `ai_generations` sekarang
     WAJIB `generation_set_id = input.generationSetId` (dulu cuma
     `.in("id", allIds)` tanpa ikat ke set-nya — generation id dari set/produk
     LAIN bisa ikut lolos kalau caller tahu/nebak UUID).
   - **Audit trail baru**: insert ke `product_history` (action
     `studio-publish`) — dulu publish AI sama sekali TIDAK tercatat di audit
     log yang sama dengan semua perubahan `products` lainnya. `ACTION_META`
     di `apps/admin/src/features/history/utils.js` sudah ditambah entrinya.
   - 3 secret (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
     `CLOUDINARY_API_SECRET` — BUKAN sama dengan `VITE_CLOUDINARY_UPLOAD_PRESET`
     yang dipakai admin/pos, itu unsigned preset, gak butuh api_key/api_secret)
     sudah diisi user manual lewat dashboard Supabase (2026-11-19, MCP
     `create_edge_function_secret` ditolak Supabase: "Storing keys is paused").
     **Masih belum dites end-to-end** (user pilih tunggu M7, bukan tes manual
     curl sekarang) — sandbox mana pun di environment ini juga gak punya
     jalur network ke `*.supabase.co/functions/v1` (§6.10), jadi verifikasi
     HTTP beneran nunggu halaman generate/publish Studio jadi (M7, caller
     pertama) atau tes manual dari browser/Vercel preview asli. Ada data
     sampel siap pakai kalau mau tes manual sewaktu-waktu: generation set
     `00173215-2ca2-4916-a4d4-12a356e5adb2` (produk `D-085-PRS`, 3 gambar
     `completed`, sudah pernah dipublish sebelumnya jadi aman diulang). Belum
     ada test Deno (lihat §6.6 — gak ada tooling `deno` lokal di sandbox
     manapun sejauh ini, 3 function CRUD studio M3 lainnya juga belum ada
     test-nya, retroaktif).
3. RLS baru dicek sebagian (products, transfers, tabel `ai_*`) — belum
   sapu bersih ~70 tabel. Ada task tersendiri buat ini.
4. Biaya generate AI Studio (`ai_cost_log`, nyata dari fal.ai) gak pernah
   masuk laporan Admin/Finance — gap integrasi, bukan bug, masuk backlog
   M5/M7.
5. Belum ada error tracking (Sentry/sejenis) di app manapun — direncanakan
   jadi bagian M3a.
6. **Per 2026-12-19**: 28 file test Deno untuk 10 dari 26 fungsi (`finance-config`, `finance-pettycash`, `finance-karyawan`, `studio-ai-*`, `studio-content-publish`, `studio-publish`, `studio-template`) + `_shared`; 16 fungsi lain (termasuk `produk-crud`, `stok-opname-crud`, semua `notify-*`) masih tanpa test. Catatan asli: Edge Function belum ada test otomatis sama sekali (cuma
   deploy+typecheck) — jadi syarat wajib mulai M4 dst. **Per 2026-12-12
   masih 0 test Deno untuk 18 function di `supabase/functions/`**
   (termasuk `produk-crud`/`stok-opname-crud` yang sudah dipanggil Admin).
7. `npm audit` nunjukin 13 kerentanan (5 moderate, 8 high) — SEMUA di
   dev-tooling (vite, postcss, browserslist, dll), BUKAN kode yang jalan
   di browser user. Gak mendesak, tapi perlu `npm audit fix` suatu saat.
8. Sudah dicek & TERNYATA AMAN (jangan dicurigai ulang): service worker
   Admin/POS cuma buat push notification, gak nyimpen cache file apapun
   (gak ada risiko JS lama ke-cache pas Edge Function API berubah); ukuran
   database cuma 30MB, jauh dari limit manapun; POS baca
   `bahan_pembelian`/`bahan_pinjam` itu BUKAN bug, itu buat hitung BEP yang
   benar di fitur Laporan.
9. Sudah dihapus (2026-11-08, lihat migrasi
   `20261107_drop_stale_stok_warna_backup_tables.sql`): 6 tabel backup
   manual `stok_warna_backup*` yang gak kepake kode manapun.
10. ✅ **RESOLVED (2026-11-19)** — ~~sandbox TIDAK PUNYA jalur network ke
    Supabase, semua Edge Function belum pernah dites beneran~~: dikonfirmasi
    ulang bahwa SELURUH host `*.supabase.co` (bukan cuma `/functions/v1`)
    ketutup dari sandbox sesi cloud manapun (proxy outbound nolak eksplisit,
    dicek `curl` langsung — berlaku juga buat `/rest/v1/rpc/...`, jadi RPC
    langsung sama sekali gak lebih "testable" dari sandbox dibanding Edge
    Function). Karena itu, verifikasi WAJIB dari browser asli user sendiri,
    bukan dari sini. **Sudah dites user (2026-11-19) dari Console browser
    beneran, 2 percobaan gagal dulu sebelum berhasil** — berguna dicatat
    penyebabnya biar gak keulang:
    1. Percobaan pertama gagal dgn `TypeError: ... non ISO-8859-1 code
       point` — token JWT panjang yang di-paste dari chat ke aplikasi
       catatan user ketukar jadi karakter bullet (●) oleh fitur
       penyamaran-rahasia aplikasi itu, bukan masalah di Edge Function-nya.
    2. Percobaan kedua gagal dgn CSP `Refused to connect` — browser yang
       dipakai masih di tab `claude.ai` (atau sejenis), yang CSP-nya sendiri
       cuma izinin daftar domain tertentu (vercel/sentry/pusher/dll),
       TIDAK termasuk Supabase-nya Deera. Bukan masalah di Edge
       Function-nya juga.
    3. **Fix**: pindah ke tab yang alamatnya beneran `catalog.deera.id`,
       pakai fetch tanpa header auth (sempat di-redeploy `products` dgn
       `verify_jwt:false` khusus buat tes ini — data `products` emang
       udah publik, aman — lalu dikunci lagi `verify_jwt:true` begitu tes
       selesai). **Hasilnya SUKSES**: 192 produk kebaca lengkap
       (`kode`/`nama`/`image`/`detail`/`position`, dst) lewat
       `fetch(".../functions/v1/products", {method:"POST", body:
       {action:"list"}})` — pola `{action,input}` + CORS + response shape
       `{data: [...]}` TERBUKTI jalan betulan di browser nyata, bukan
       cuma lolos TypeScript/deploy. M4 (Admin) boleh lanjut.
    **Pelajaran buat tes manual Edge Function selanjutnya**: (a) jangan
    suruh user paste token panjang lewat aplikasi catatan pihak ketiga,
    tes tanpa auth header dulu kalau actionnya baca data publik; (b)
    pastikan tab browser yang dipakai beneran domain Deera (`catalog.
    deera.id`/`admin.deera.id`), bukan tab lain yang CSP-nya ketat.
11. ✅ **RESOLVED (dicek 2026-12-19)** — `notify-sampel-comment` dan `notify-sampel-mention` sudah tidak ada di daftar fungsi live. Catatan asli: 🟡 **2 Edge Function mati di repo, kemungkinan masih ACTIVE di Supabase
    live** — sync pass 2026-11-19 menghapus `notify-sampel-comment` dan
    `notify-sampel-mention` dari repo (ikut penghapusan fitur komentar/
    mention sampel di master), tapi penghapusan FILE di repo TIDAK otomatis
    undeploy fungsi yang sudah live. Belum dicek ulang `list_edge_functions`
    setelah sync pass ini — kalau masih ACTIVE, matikan manual lewat
    Supabase dashboard/MCP (bukan masalah besar, tapi sia-sia kalau
    dibiarkan nyantol selamanya).
12. 🔴 **INSIDEN DATA PRODUCTION (2026-11-20 01:13 UTC)** — saat porting
    `pindah-stok-lokasi` (M4), RPC `move_stok_lokasi('gudang','cideng')`
    dites LANGSUNG di database production dengan asumsi salah bahwa
    fungsinya per-produk (seperti test produk ZZTEST-* sebelumnya di
    produk/stok-opname). Ternyata `move_stok_lokasi` beroperasi ke
    SELURUH tabel `stok_warna` (bukan di-filter kode) — akibatnya
    **224 baris lintas SEMUA produk kena pindahkan gudang→cideng
    (total 1208 pcs), stok gudang semua produk jadi 0** di database
    nyata, bukan data tes. Proyek masih plan Supabase Free (lihat risiko
    #1) — **tidak ada backup otomatis / PITR**, jadi kemungkinan BESAR
    tidak bisa dipulihkan lewat database sendiri. User sedang dimintai
    cek: (a) dashboard Supabase Backups (kadang ada snapshot walau bukan
    PITR berbayar), (b) hubungi Supabase Support soal retensi WAL
    jangka pendek, (c) sumber data lain (hasil stok opname terakhir,
    export manual, cache lokal POS) buat rekonstruksi manual.
    **Pelajaran wajib buat RPC M4/M5/M6 selanjutnya**: SEBELUM
    menjalankan RPC apapun langsung di database production untuk
    verifikasi, WAJIB baca definisi fungsinya SAMPAI HABIS dan pastikan
    scope-nya (per-kode? per-row? atau global ke seluruh tabel?) —
    jangan asumsi dari nama fungsi atau dari pola RPC sebelumnya yang
    kebetulan per-produk. Kalau fungsinya beroperasi global/tanpa filter
    kode, JANGAN pernah dites langsung di production — minta dibuatkan
    Supabase branch/preview DB dulu (`create_branch`), atau transaksikan
    manual (`BEGIN; ...; ROLLBACK;`) kalau cuma mau lihat hasil tanpa
    commit.

    **✅ PEMULIHAN BERHASIL (2026-11-20, hari yang sama)**: dari 224
    baris yang kena, **222 berhasil direkonstruksi & dikembalikan**,
    tervalidasi 2 metode independen (angka stok-opname terakhir +
    transfer yang approved di antara waktu opname & insiden, VS hasil
    sisa matematis dari `cideng_now` — insiden ini cuma mindahin
    gudang→cideng, jadi total per baris harus konservasi; kedua metode
    cocok persis di 222/222 baris, 0 yang beda — keyakinan tinggi bukan
    tebakan). 1 baris data tes (`ZZTEST-MOVE`) dihapus. **1 baris produk
    asli** (`D-085-PRS`, Midi, HIJAU) TIDAK punya histori stok-opname
    sama sekali — dibiarkan apa adanya (`gudang:0, cideng:8`), nunggu
    user cek fisik manual. User (toko) yang menyelamatkan situasi ini
    dengan detail operasional yang saya gak tahu (jadwal pasar, transfer
    mana yang relevan) — data pasti rusak permanen kalau user gak
    kasih konteks itu.
13. 🟡 **INSIDEN KECIL (2026-11-20, M4 cluster produksi-bahan/produksi-hpp/
    produksi-record)** — nambah parameter baru (`p_sumber`, ada default)
    ke `delete_product_cascade` lewat `CREATE OR REPLACE FUNCTION` TIDAK
    me-replace fungsi lama, malah bikin OVERLOAD baru (2 fungsi
    `delete_product_cascade` sekaligus: 1-arg lama + 2-arg baru) — beda
    dari asumsi awal. Akibatnya tombol "Hapus Produk" di halaman Admin
    **sempat rusak** (PostgREST manggil RPC pakai named parameter, jadi
    ambigu fungsi mana yang dipanggil kalau 2 overload sama-sama cocok) —
    bukan masalah data (gak ada yang hilang/salah), cuma aksi delete-nya
    gagal total (fail-safe). Ketahuan & dibereskan dalam hitungan menit
    lewat `DROP FUNCTION IF EXISTS` (signature lama) sebelum
    `CREATE OR REPLACE` (signature baru), diverifikasi `pg_proc` cuma
    sisa 1 fungsi + tes BEGIN/ROLLBACK kedua cara panggil (dengan/tanpa
    parameter baru). **Pelajaran tambahan di luar risiko #12**: menambah
    PARAMETER ke fungsi existing (bukan cuma mengubah definisi) juga
    perlu `DROP FUNCTION IF EXISTS <signature lama>` dulu — `CREATE OR
    REPLACE` cuma aman kalau signature (nama+tipe+urutan parameter)
    PERSIS sama dengan yang sudah ada, titik.

    Sisa cluster (`merge_bahan_dupe_group`, `save_hpp_template`/
    `save_hpp_config_value`, `create_produksi_batch`/
    `update_produksi_batch`) semuanya fungsi BARU (gak ada isu overload)
    — diverifikasi BEGIN/ROLLBACK seperti biasa, semua ✅. Detail lengkap
    di commit message masing-masing, bukan diulang di sini.
14. 🟠 **INSIDEN PRODUCTION NYATA (2026-11-20, dilaporkan user langsung)**
    — approve transfer di `admin.deera.id` gagal total dengan error
    PostgREST `PGRST202` ("Could not find the function
    public.approve_transfer(p_approver_email, p_approver_name,
    p_transfer_id)"). Sebab: `admin.deera.id` production deploy dari
    branch `main`, yang **belum di-merge** sama branch kerja M4 sesi ini
    (`claude/zen-carson-yy4twu`) — jadi frontend yang live masih kode
    LAMA (manggil `approve_transfer` dgn 3 parameter: `p_transfer_id`,
    `p_approver_email`, `p_approver_name`). Tapi RPC-nya sendiri sudah
    diubah LANGSUNG ke database production (lewat Supabase MCP, cara
    yang dipakai semua RPC fix sesi ini) jadi cuma 1 parameter waktu fix
    identity-spoofing tadi (`20e5d30`). Begitu DB berubah duluan sementara
    frontend belum ikut, caller lama langsung gak ketemu fungsinya.

    **Ini pola risiko baru yang beda dari insiden #12/#13**: di situ
    masalahnya salah assume scope atau salah assume CREATE OR REPLACE
    me-replace in-place. Di sini masalahnya adalah **urutan deploy** —
    DB berubah instan (lewat MCP), sementara frontend production nunggu
    merge+deploy dari `main`. SETIAP RPC yang:
    (a) sudah ada SEBELUM sesi M4 ini (bukan RPC baru), DAN
    (b) signature-nya diubah (bukan cuma ganti isi function body),
    berisiko kena masalah yang sama — karena frontend production yang
    belum merge pasti masih kirim shape lama.

    **Fix**: tambah balik signature lama sebagai shim tipis yang cuma
    delegasi ke versi baru (parameter identitas lama diabaikan total,
    bukan dipakai — itu justru lubang yang sudah diperbaiki). Dicek dulu
    `move_stok_lokasi` kena masalah SAMA (4 parameter lama -> 2 baru) dan
    diperbaiki SEKALIAN sebelum ada laporan, bukan nunggu insiden kedua.
    RPC lain yang diubah sesi ini (`save_product`, `delete_product_cascade`,
    `save_stok_opname`, dan semua RPC produksi-bahan/hpp/record/cmt/sampel)
    AMAN dari pola ini karena itu semua RPC **BARU** — frontend production
    lama gak pernah manggilnya sama sekali (masih pakai `supabase.from()`
    langsung), jadi gak ada caller lama yang bisa putus.

    **Pelajaran standing buat sisa M4/M5/M6**: begitu mau ubah SIGNATURE
    (bukan isi) RPC yang SUDAH ada sebelum sesi rewrite ini, cek dulu
    apakah RPC itu sudah dipanggil production frontend yang LIVE (bukan
    cuma kode di branch kerja) — kalau iya, WAJIB tambah compat shim
    signature lama di migration yang SAMA, jangan nunggu sampai user
    lapor error. Shim-shim ini (`20261120_legacy_rpc_compat_shims.sql`)
    boleh dihapus setelah branch M4 di-merge & production ikut deploy.
15. ✅ **RESOLVED (2026-11-21)** — ~~`products` expose `hpp` (harga pokok) ke
    SEMUA pengunjung publik Catalog~~: `pg_policies` LIVE dicek (bukan cuma
    migrasi checked-in) — `products` punya policy `"Public read"`
    (`roles: public`, `qual: true`) yang beneran aktif, dan `fetchProducts()`
    (`packages/shared/features/products/api.ts`) masih `select("*")` —
    `hpp` kebawa ke tiap network response Catalog. **Sudah ada desain
    perbaikan 2-langkah di `docs/product/pr-plan.md` PR-007/008/009** dari
    sesi sebelumnya (sengaja dipisah, soak period 48-72 jam antar
    langkah 008→009) — PR-007 (bikin view `products_public` tanpa `hpp`)
    dieksekusi sesi ini: `supabase/migrations/20261121_products_public_view.sql`.
    **Temuan tambahan penting saat eksekusi**: `GRANT SELECT ... TO anon`
    polos di view baru TERNYATA ikut dapat INSERT/UPDATE/DELETE/TRUNCATE/
    REFERENCES/TRIGGER juga utk `anon`+`authenticated` — bukan dari
    perintah grant-nya, tapi dari `pg_default_acl` project ini yang
    sudah lama set `ALTER DEFAULT PRIVILEGES ... GRANT ALL ON TABLES TO
    anon, authenticated, service_role` level schema `public` (role
    `postgres`). Karena `products_public` itu view 1-tabel polos (tanpa
    WHERE/GROUP BY/DISTINCT), Postgres anggap auto-updatable — kalau gak
    ketahuan, `anon` bisa UPDATE/DELETE/INSERT ke `products` ASLI lewat
    view ini (view non-`security_invoker` jalan sbg owner, jadi nembus
    RLS authenticated-only di tabel dasarnya). Dibenerin di migrasi
    terpisah (`20261121_products_public_view_revoke_writes.sql`) —
    diverifikasi `BEGIN; SET LOCAL ROLE anon; ...` dulu (anon bisa SELECT,
    gak bisa UPDATE, `hpp` gak ada di `select *`) sebelum dianggap aman.
    Dicek juga: gak ada view LAIN di project ini yang kena hal sama (query
    `role_table_grants` utk `anon` + privilege ≠ SELECT di semua view,
    kosong). **Pelajaran utk migrasi berikutnya yang nge-`GRANT` ke
    `anon`/`authenticated` di project ini**: SELALU cek ulang
    `role_table_grants` setelah grant, jangan asumsi cuma dapat privilege
    yang diminta — default-privileges project ini lebih longgar dari yang
    kelihatan di statement grant-nya sendiri. **Belum**: PR-008 (Catalog
    pindah fetch ke `products_public`), PR-009 (cabut akses anon ke tabel
    `products` asli — WAJIB soak 48-72 jam setelah PR-008 live, jangan
    di-merge di hari yang sama), PR-010 (`stok_warna` anon access, severity
    lebih rendah — expose stok exact per lokasi, bukan cost price).
16. 🟡 **Status per 2026-12-19**: #1 sebagian beres (backup harian jalan, plan belum dicek ulang), #11 dan #17 beres, #6 sebagian. Masih terbuka: #3 (sapu bersih RLS ±70 tabel), #5 (error tracking), PR-009/PR-010 (§#15). **Status per 2026-12-12 (dicek ulang)**: #1 (plan Free, tanpa backup)
    masih terbuka — backup manual terjadwal belum dibuat. #3 (sapu bersih
    RLS ±70 tabel) belum. #5 (error tracking) belum. #11 (2 Edge Function
    mati) belum dicek. PR-009/PR-010 (§#15) belum dieksekusi.
17. ✅ **RESOLVED** — skema + RLS tabel `ai_*` sudah ada di `supabase/migrations/20261212_studio_ai_tables_baseline.sql` (`DATABASE.md` belum dicek). Catatan asli: 🟠 **Tabel Studio `ai_*` tidak ada di migrasi repo (dicatat
    2026-12-12)** — `apps/studio` + `studio-*` Edge Function baca/tulis
    `ai_models`, `ai_poses`, `ai_background_presets`, `ai_accessory_presets`,
    `ai_generation_sets`, `ai_generations` (dan `ai_cost_log`), tapi
    `supabase/migrations/` tidak punya satu pun definisinya — skemanya cuma
    ada di DB live, warisan repo deerastudio. Begitu repo deerastudio
    dihapus, skema ini tidak terdokumentasi di mana pun. Perlu: dump skema
    + RLS live tabel `ai_*` jadi file migrasi (baca-saja ke DB, tidak
    mengubah data), dan masukkan ke `DATABASE.md`. Sebaiknya sebelum M7.
18. 🟡 **Dokumen status ini sempat basi 2026-11-21 → 2026-12-12** — seluruh
    kerja komponen TSX Admin (2026-11-28 s.d. 2026-12-05) tidak tercatat di
    sini, padahal aturan §2 minta update tiap milestone. Akibatnya beda
    persepsi antar sesi ("M4 selesai" vs kenyataan cuma TS-nya). Tiap sesi
    yang menyelesaikan bagian milestone wajib update baris tabel §2 di
    komit yang sama.
19. 🟠 **`refactor` tertinggal 36 komit dari `master` (dicek 2026-12-19)**
    — sync Sabtu 19 Des belum jalan, sync terakhir 12 Des. Yang belum masuk
    termasuk 3 fix POS (#160, #161, #170), kasbon vendor CMT + invoice CMT
    (Admin + Finance, #155–#158) dan workflow backup. Makin lama makin
    banyak konflik, terutama di Finance yang sedang dikerjakan. Wajib di-sync
    sebelum M6 (POS) dimulai.
20. 🟡 **Edge Function di repo tapi belum live (dicek 2026-12-19)** —
    `finance-config`, `finance-pettycash`, `finance-karyawan` tidak ada
    di daftar fungsi live. Untuk Finance,
    halamannya juga belum dipindah: masih baca-tulis tabel langsung. Deploy
    ke produksi butuh persetujuan Denny, lalu tes HTTP beneran sebelum
    caller di browser dipindah (aturan §2).

## 7. Peta koneksi lintas-app (ringkas — detail penuh ada di riwayat chat 2026-11-08)

Tabel yang dipakai 2+ app, wajib dicek dampaknya tiap kali salah satu app
di-migrasi supaya gak putus koneksinya:

- `products` — Admin tulis, Catalog/POS/Finance baca, **Studio tulis balik**
  (foto hasil generate, lihat celah keamanan di §6.2).
- `profiles` — semua app upsert pas login (lewat `useAuth` shared).
- `stok_warna` — Admin & POS sama-sama baca/tulis (ini sumber race-condition
  yang sudah diketahui, Finance baca doang buat costing).
- `product_history` — audit log bersama Admin+POS.
- `hpp_template` — Admin authors, POS & Finance baca buat margin/payroll.
- `karyawan`, `jahit_cards` — penghubung data produksi (Admin) ↔ payroll
  (Finance).

## 8. Kalau mulai sesi baru tanpa context sama sekali

1. Baca file ini dulu, lalu `CLAUDE.md` (sudah ada pointer ke file ini di
   bagian atasnya).
2. Cek task list aktif (kalau masih ada dari sesi sebelumnya) atau anggap
   tabel "Status Milestone" di atas sebagai kebenaran terakhir.
3. Jangan tanya ulang keputusan yang sudah difinalkan di §5 — itu sudah
   dibahas & diputuskan, bukan pertanyaan terbuka.
4. §6 adalah daftar hal nyata yang masih belum beres — jangan anggap
   semuanya sudah aman cuma karena kodenya kelihatan rapi.
