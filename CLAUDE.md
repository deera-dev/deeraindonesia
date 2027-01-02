# CLAUDE.md — Panduan Kodebase Deera Indonesia

> File ini dibaca oleh AI assistant (Claude, Copilot, dll) untuk memahami
> struktur, konvensi, dan aturan kerja codebase ini. Baca seluruhnya sebelum
> membuat perubahan apa pun.

---

> 🔵 **Sedang ada rewrite stack besar-besaran (mulai Nov 2026)** — TypeScript,
> TanStack Router/Query, Zod, Biome, BFF via Supabase Edge Functions, design
> system baru "Aurum", + app ke-5 `apps/studio`. Semua app sudah TypeScript +
> TanStack Router; Edge Functions dan Aurum masih berjalan per app. **Baca
> [`docs/decisions/stack-rewrite-2026.md`](docs/decisions/stack-rewrite-2026.md)
> DULU** untuk status tiap milestone, aturan kerja yang sudah disepakati,
> keputusan final yang jangan dibahas ulang, dan risiko yang belum beres.
> Kalau isi dokumen ini bertentangan dengan kode, kode yang benar.

---

> ⚠️ **PERINGATAN KRITIS — Truncation pada Linux Mount**
>
> Windows file tools (`Edit`/`Write`) **WAJIB DILARANG** untuk menulis ke path
> `/sessions/.../mnt/deeraindonesia/...` karena menyebabkan **silent truncation**
> — file terpotong di tengah tanpa error, merusak JS/JSX secara diam-diam.
>
> **Aturan mutlak untuk semua penulisan file:**
> 1. Selalu gunakan **Python** (`open(path, "w").write(...)`) atau **bash heredoc**
>    (`cat > /path << 'EOF' ... EOF`) ke path Linux.
> 2. Setelah menulis, **verifikasi** dengan `tail -5 <file>` atau `wc -l <file>`.
> 3. Untuk file >100 baris, verifikasi juga bahwa closing brace/tag terakhir ada.
>
> **Tools deteksi & pencegahan (sudah dikonfigurasi di repo ini):**
> - `./scripts/check-truncation.sh` — scan semua JS/JSX pakai esbuild, laporan file rusak
> - `./scripts/check-truncation.sh --staged` — scan hanya file yang di-git-add
> - Git pre-commit hook aktif via Husky (`.husky/pre-commit`) — blok commit otomatis jika ada file rusak,
>   terpasang otomatis saat `npm install` (script `prepare`), tidak perlu `git config` manual lagi.

---

## Prinsip Kerja Umum

> Sumber asli (user upload ulang 2026-11-08, sekarang tersimpan verbatim di
> repo, bukan rekonstruksi lagi): [`docs/reference/coding-principles.md`](docs/reference/coding-principles.md)
> + contoh kodenya [`docs/reference/coding-principles-examples.md`](docs/reference/coding-principles-examples.md).
> Juga ada [`docs/reference/target-stack-readme.md`](docs/reference/target-stack-readme.md)
> — referensi arsitektur target ("doubleco") yang jadi acuan rewrite stack
> di `docs/decisions/stack-rewrite-2026.md`.

Berlaku untuk SEMUA pekerjaan di repo ini, bukan cuma rewrite stack — lihat
file di atas untuk teks lengkap + contoh kodenya:

1. **Think before coding** — jangan asumsi diam-diam. Kalau ada beberapa
   interpretasi, atau ada pendekatan lebih simpel, atau ada yang gak jelas
   — ngomong/tanya DULU, jangan pilih sendiri lalu jalan.
2. **Simplicity first** — kode paling minim yang beneran selesaikan
   masalah. Gak ada fitur di luar yang diminta, gak ada abstraksi buat
   kode sekali-pakai, gak ada "fleksibilitas" yang gak diminta.
3. **Surgical changes** — sentuh cuma yang perlu. Jangan "sambil
   benerin" kode/komentar/format di sekitarnya, jangan refactor yang gak
   diminta, ikutin gaya kode yang ada walau beda pendapat. Kode mati yang
   TIDAK terkait perubahan ini disebutin aja, jangan dihapus sendiri.
4. **Goal-driven execution** — ubah task jadi kriteria sukses yang bisa
   diverifikasi (test yang reproduce bug dulu, baru bikin lulus; dst),
   bukan "saya review & perbaiki" yang vague. Untuk task multi-step,
   nyatain rencana singkat dengan cara verifikasi tiap langkahnya.

⚠️ **Konflik yang belum diputuskan (sengaja ditunda, user: "nanti saja gak
masalah" 2026-11-09)** — `docs/reference/coding-principles.md` (prinsip
umum) BUKAN soal komentar kode, tapi `docs/reference/target-stack-readme.md`
bilang **gak boleh ADA komentar sama sekali** (kecuali 2 pengecualian sempit:
`/// <reference>` dan constraint urutan plugin). Ini LEBIH KETAT dari aturan
Deera sendiri di §13 bawah ("boleh 1 baris pendek kalau alasannya gak
kelihatan dari kode"). Tanyakan kalau ini jadi relevan beneran (lagi nulis
komentar di kode baru) — jangan asumsi salah satu otomatis menang, dan
jangan tanya ulang cuma karena topiknya ketemu lagi di dokumen.

## Releases

- Collect finished PRs instead of merging each one. When about 15 minutes pass with nothing new, merge everything once as a single PR with green CI. Merge right away only when Denny asks for it fast.
- Every merge to `master` can cost up to 5 of Vercel's 100 deployments per day, so check for room first (`DEPLOYMENT.md` §6) and confirm afterwards that each changed app is live.

## Prinsip UX/Produk

> Ditempel user 2026-11-09, berlaku untuk SEMUA app (bukan cuma Aurum) —
> tiap halaman yang di-migrasi (M2-M7) wajib dicek terhadap daftar ini,
> bukan cuma dicek lulus typecheck/test. Beberapa sudah konkret kejadian
> di Aurum (lihat catatan "✅ sudah ada" per poin); yang belum, jadi hal
> yang harus diperhatikan pas ngerjain fitur, bukan sekadar slogan.

1. **Berpusat pada Pengguna** — desain dari kebutuhan/kebiasaan nyata
   pengguna (kasir di pasar, staff admin, tim kreatif Studio), bukan
   ikut tren/keinginan pembuat semata. ✅ Sudah jadi alasan utama kenapa
   Aurum `light` default di Admin/POS/Finance (kasir baca HP siang hari),
   bukan `dark` di semua app.
2. **Intuitif & Mudah Dipakai** — pengguna baru maupun lama langsung
   paham tanpa baca panduan rumit. ✅ Ini argumen utama kenapa arah
   "Ledger" (minimal, presisi) dipertimbangkan serius buat app
   operasional, bukan cuma "Atelier Noir" yang lebih dekoratif.
3. **Navigasi Jelas & Konsisten** — tata letak menu/tombol & alur antar
   halaman gak berubah-ubah di seluruh app. ✅ Pola BottomNav per app
   (§8) + komponen Aurum yang dipakai bareng (M3a) ada buat ini — jangan
   bikin pola navigasi baru per fitur.
4. **Umpan Balik Cepat** — tiap aksi (klik "Kirim"/"Bayar") dapat respons
   jelas: loading, tanda centang, atau pesan error yang mudah dimengerti.
   ✅ Button Aurum punya state `loading` bawaan, Badge buat status, pulsa
   buat "lagi diproses" (lihat §4 Aurum di `stack-rewrite-2026.md`) — WAJIB
   dipakai, jangan bikin tombol tanpa state loading/error sendiri-sendiri.
5. **Kecepatan & Performa** — halaman dimuat cepat, gak bikin pengguna
   bosan/frustrasi nunggu. 🔲 Belum konkret — ini alasan task
   code-splitting Admin (M4) ditambahkan; belum ada budget/angka loading
   time yang disepakati, belum ada pengukuran otomatis (Lighthouse dst).
6. **Aksesibilitas** — bisa dipakai berbagai kalangan, termasuk yang
   punya keterbatasan fisik/sensorik. ✅ Sebagian — semua token warna
   Aurum sudah dicek kontras WCAG (≥4.5:1 teks, ≥3:1 border/focus-ring)
   di kedua tema, status warna gak pernah sendirian (selalu + ikon/label).
   🔲 Belum ada test aksesibilitas otomatis (axe-core dst), belum dicek
   keyboard-navigation/screen-reader beneran di app manapun.
7. **Copywriting Jelas (UX Writing)** — microcopy akurat, ramah, gak
   membingungkan. ✅ Sudah jadi aturan eksplisit di README Aurum ("tulis
   kayak penjual pasar/kasir ngomong, 'Simpan Perubahan' bukan 'Submit',
   error bilang apa yang salah & cara benerinnya bukan 'Error 422'").

Belum ada mekanisme CEK OTOMATIS buat 1, 2, 3, 7 (sifatnya kualitatif) —
jadi tiap audit per-app (M4-M7) harus eksplisit nanya "apakah halaman ini
gampang dipakai kasir/staff yang belum pernah lihat UI baru ini?", bukan
cuma "apakah ini lulus test?".

## 1. Gambaran Proyek

**Deera Indonesia** adalah sistem manajemen bisnis fashion (gamis/mukena) berbasis
web yang terdiri dari **5 aplikasi terpisah** dalam satu monorepo npm workspaces:

| App     | Path             | URL                | Deskripsi                            |
| ------- | ---------------- | ------------------ | ------------------------------------ |
| Catalog | `apps/catalog`  | catalog.deera.id   | Katalog publik, snap-scroll, no auth |
| Admin   | `apps/admin`    | admin.deera.id     | Panel manajemen internal             |
| POS     | `apps/pos`      | pos.deera.id       | Point of Sale, offline-first         |
| Finance | `apps/finance`  | finance.deera.id   | Keuangan & penggajian internal       |
| Studio  | `apps/studio`   | —                  | Foto produk dengan AI                |

Shared code berada di `packages/shared` dan di-import sebagai `@deera/shared`.

---

## 2. Tech Stack

```
Bahasa     : TypeScript strict (file test sebagian besar masih .js/.jsx)
Frontend   : React 19 + Vite + Tailwind CSS v3 (Studio: v4)
Routing    : TanStack Router, code-based, di apps/<app>/src/router.tsx
Design     : Aurum (kelas aurum-* + komponen @deera/shared/components/aurum)
Data fetch : TanStack Query v5 (satu-satunya mekanisme fetch/cache dari Supabase)
State      : Zustand v5 (satu-satunya mekanisme state client: draft, filter, modal, tab)
Backend    : Supabase (PostgreSQL + Auth + Realtime + RLS)
Storage    : Cloudinary (gambar produk)
Offline    : Dexie (IndexedDB wrapper, khusus POS — TIDAK pakai TanStack Query, lihat §8)
Lint       : Biome
Monorepo   : npm workspaces, Vertical Slice Architecture (lihat §4)
Deploy     : Vercel (per-app)
```

---

## 3. Perintah Development

```bash
# Jalankan satu app
npm run dev:catalog
npm run dev:admin
npm run dev:pos
npm run dev:finance
npm run dev:studio

# Build satu app
npm run build:catalog
npm run build:admin
npm run build:pos
npm run build:finance
npm run build:studio

# Build semua
npm run build:all
```

> Test: Vitest + RTL per workspace (`npm run test`, lihat §7).
> Lint: `npm run lint` (Biome). Typecheck: `npx tsc --noEmit -p apps/<app>` (atau `-p packages/shared`).

---

## 4. Struktur Monorepo

Codebase ini disusun dengan **Vertical Slice Architecture**: kode dikelompokkan
per fitur/use-case (`features/<nama-fitur>/`), bukan per layer teknis. Tidak
ada lagi folder datar `components/`, `hooks/`, `pages/` yang menampung semua
domain dalam satu app — setiap fitur membawa api/query/store/component/page-nya
sendiri dalam satu folder.

```
deeraindonesia/
├── apps/
│   ├── <app>/                      # catalog | admin | pos | finance | studio
│   │   └── src/
│   │       ├── App.tsx             # RouterProvider saja
│   │       ├── router.tsx          # Daftar route (TanStack Router) — import halaman dari ./features/*/index.ts
│   │       ├── main.tsx            # Entry point: QueryClientProvider + render
│   │       ├── features/
│   │       │   └── <nama-fitur>/
│   │       │       ├── api.ts          # Supabase mentah, pure async — "modul level-rendah"
│   │       │       ├── queries.ts       # useQuery/useMutation (TanStack Query) membungkus api.ts
│   │       │       ├── store.ts          # (opsional) Zustand — HANYA jika ada state client asli
│   │       │       ├── hooks.ts            # PUBLIC SURFACE — komponen WAJIB import dari sini
│   │       │       ├── utils.ts             # (opsional) pure helpers: fmtRp, fmtDate, dll
│   │       │       ├── components/            # <Fitur>Page.tsx, <Fitur>Card.tsx, <Fitur>Form.tsx
│   │       │       └── index.ts                # barrel: re-export hooks publik + komponen Page
│   │       └── shared/              # lintas-fitur milik app INI SENDIRI (bukan business logic)
│   │           └── components/        # AppBottomNav, ProtectedRoute, AppHeader, Layout
│   │
│   └── pos/src/                    # struktur sama + 2 folder TAMBAHAN (sengaja TIDAK dipindah):
│       ├── hooks/useProducts.ts    # offline-first hook — INTI sync, lihat §8 & docs/architecture/architecture.md §9-11
│       └── lib/{db.ts,sync.ts}     # Dexie schema + syncStok/syncProducts (Promise lock + transaction atomik)
│
├── packages/
│   └── shared/                     # @deera/shared — "shared kernel" lintas-app
│       ├── features/
│       │   ├── auth/        { api.ts, hooks.ts }              # signIn, signOut, useAuth
│       │   ├── products/    { api.ts, queries.ts, hooks.ts }   # ganti module-level cache lama
│       │   ├── transfers/   { api.ts, queries.ts, hooks.ts }
│       │   ├── stok/        { api.ts, queries.ts, hooks.ts }   # useStokByLocation
│       │   ├── theme/       { store.ts, hooks.ts }              # Zustand, no server data
│       │   └── toast/       { store.ts, hooks.ts }               # Zustand pub-sub
│       ├── lib/
│       │   ├── supabase.ts       # singleton client — satu-satunya titik akses Supabase mentah
│       │   ├── queryClient.ts     # factory createAppQueryClient(), dipakai semua app main.tsx
│       │   ├── constants.ts, marketDay.ts, storeInfo.ts, cloudinary.ts, waFormat.ts, bepUtils.ts
│       └── components/             # BackToTop, ToastContainer, ... + aurum/ (Button, Modal, Tabs, PageHeader, dst)
│
├── supabase/
│   ├── migrations/                 # Migration SQL (YYYYMMDD_nama.sql)
│   └── functions/                  # Edge Functions
```

**Daftar fitur per app**: lihat folder `apps/<app>/src/features/` (sumber
kebenaran, jangan disalin ke sini). Pengecualian penting: `apps/pos/src/features/penjualan`
(CRUD sale) sengaja tidak dibungkus `useQuery`/`useMutation`, lihat §8.

**Dependency Inversion — aturan yang WAJIB dipatuhi di semua fitur:**

```
Komponen UI (Page, Card, Form)
      │  HANYA boleh import dari
      ▼
features/<fitur>/hooks.ts  (atau index.ts)   ← abstraksi, public surface
      │  yang di dalamnya membungkus
      ▼
features/<fitur>/queries.ts  +  store.ts     ← implementasi (TanStack Query, Zustand)
      │  yang di dalamnya memanggil
      ▼
features/<fitur>/api.ts                      ← Supabase mentah, modul level-rendah
```

Komponen **TIDAK PERNAH** import `supabase`, Zustand store, atau Dexie
langsung — selalu lewat `hooks.ts` fitur tersebut. `api.ts` boleh diimpor
oleh `api.ts` fitur LAIN (komposisi lintas-fitur di layer yang sama, misal
`features/produk/api.ts` memanggil `features/history/api.ts` untuk audit
log) — itu bukan pelanggaran, karena keduanya sama-sama "modul level-rendah".
Yang dilarang adalah komponen (modul level-tinggi) memanggil `api.ts`
(modul level-rendah) secara langsung, melompati `hooks.ts`.

---

## 5. Routing

Semua app memakai **TanStack Router** code-based. Daftar route ada di
`apps/<app>/src/router.tsx` — itu sumber kebenarannya, jangan salin daftarnya
ke dokumen ini.

- **Admin**: base route `/`, **tanpa prefix `/admin`**. Halaman diimpor dari
  barrel fitur dan di-lazy-load per route. Halaman yang butuh login dibungkus
  `ProtectedRoute`. Test komponen yang butuh router memakai
  `apps/admin/src/shared/testing/TestRouter.tsx`.
- **POS**: navigasi lewat route (`/`, `/penjualan`, `/pelanggan`, `/laporan`,
  `/riwayat`), bukan state tab, supaya URL bertahan saat refresh. Sengaja
  **tanpa lazy load** supaya semua halaman tetap bisa dibuka saat offline.
- **Finance**: base route `/`; `/gajian/$id` adalah route dinamis detail satu
  periode gajian.
- **Catalog**: publik, tanpa login. `/` diarahkan ke `/catalog`;
  `/code/$kode` untuk detail produk.
- **Studio**: butuh login; menu model, pose, preset, dan hasil foto.

---

## 6. Database Schema (Supabase)

### Tabel Utama

#### `products`

```sql
id          uuid PK
kode        text UNIQUE  -- format: "D-{angka}-{bahan}", e.g. "D-07-OSK". Satu-satunya identitas produk
nama        text         -- TIDAK dipakai lagi, dihapus setelah go-live (supabase/after-go-live/)
bahan       text
hpp         integer      -- harga pokok produk
image       text         -- Cloudinary URL (bisa null)
video       text         -- Cloudinary URL video produk (bisa null)
detail      jsonb        -- array URL foto detail
variants    jsonb        -- [{size, harga, ld, pb}]
warna       jsonb        -- array string warna, e.g. ["HITAM","MERAH"]
position    integer      -- urutan tampil di katalog
created_at  timestamptz
```

#### `stok_warna`

```sql
id          uuid PK
kode        text         -- FK ke products.kode
size        text         -- "Midi" | "Midi Jumbo" | "Gamis" | "Gamis Jumbo"
warna       text         -- nama warna atau "_" untuk produk tanpa warna
gudang      integer
cideng      integer
tegalgubug  integer
updated_at  timestamptz
UNIQUE(kode, size, warna)
```

> Stok disimpan per kode × size × warna × lokasi.
> Produk tanpa warna menggunakan warna = `"_"`.

#### `sales`

```sql
id               uuid PK
date             date
created_at       timestamptz
type             text   -- "sale" | "retur"
location         text   -- "gudang" | "cideng" | "tegalgubug"
buyer_name       text
buyer_hp         text
pelanggan_id     uuid   -- FK ke pelanggan (nullable)
items            jsonb  -- [{kode, size, warna, harga, qty, hpp}]
discount         integer
total            integer
stok_adjustments jsonb  -- [{kode, size, warna, location, delta}]
created_by_email text
created_by_name  text
supabase_id      uuid   -- untuk reconcile offline→online
```

`edit_history` (jsonb) = `[{at, by, note, changes}]`. Alasan (`note`) boleh kosong; `changes` diisi
sendiri saat simpan (`saleChanges` di `apps/pos/src/features/penjualan/saleChanges.ts`). `EditSale` selalu
memuat isi terbaru dari server dulu (`loadSaleForEdit`), supaya perubahan dari HP lain tidak tertimpa.

Retur disimpan sbg baris `sales` terpisah (`type: "retur"`). Item retur membawa `retur_dari`
(client_ref / id transaksi asal) dan baris retur ikut `pelanggan_id` transaksi asal. Transaksi asal
TIDAK diubah di database; tampilannya (riwayat pelanggan, Laporan, struk, surat jalan, share foto)
dikurangi retur lewat `buildReturView` (`apps/pos/src/shared/lib/returUtils.ts`). Retur lama tanpa
`retur_dari` dicocokkan ke transaksi terakhir pembeli yang sama yang memuat barang tsb.
Retur gabungan (beberapa transaksi sekaligus, `useCreateReturs`) tetap SATU baris retur per transaksi asal,
supaya diskon, lokasi, stok, dan laporan ikut transaksinya. Barisnya disatukan lewat `return_group` di item
(plus `return_from_date` buat struk); `strukOf` di `buildReturView` menggabungkannya jadi satu struk.

#### `transfers`

```sql
id              uuid PK
transfer_no     text         -- format: "SJ-YYYYMMDD-{rand3}"
from_location   text
to_location     text
items           jsonb        -- [{kode, size, warna, qty}]
notes           text
status          text         -- "pending" | "approved" | "rejected"
created_by      text
created_by_name text
approved_by     text
approved_at     timestamptz
rejected_by     text
rejected_at     timestamptz
created_at      timestamptz
```

#### `product_history`

```sql
id              uuid PK
action          text   -- "tambah"|"edit"|"hapus"|"transfer-buat"|"transfer-approve"|
                       --   "transfer-reject"|"stok-opname"|"batch-produksi"|
                       --   "hpp-simpan"|"hpp-hapus"|"bahan-beli"|"bahan-pinjam"|"bahan-hapus"
category        text   -- "produk" | "transfer" | "stok" | "produksi"
kode            text
nama            text
snapshot        jsonb  -- state SETELAH perubahan
before_snapshot jsonb  -- state SEBELUM perubahan
user_email      text
user_name       text
changed_at      timestamptz DEFAULT now()
```

#### `pelanggan`

```sql
id        uuid PK
nama      text
no_hp     text
alamat    text
updated_at timestamptz
```

#### `expected_stok`

```sql
id           uuid PK
kode         text
size         text
warna        text DEFAULT '_'
expected_qty integer DEFAULT 0
updated_at   timestamptz
UNIQUE(kode, size, warna)
```

#### `hpp_template`

```sql
id              uuid PK
kode_produk     text UNIQUE
total_hpp       integer
bahan_items     jsonb   -- [{nama_bahan, kode_bahan, satuan, qty_per_baju, harga_satuan}]
upah_jahit      integer
bordir          integer
biaya_studio    integer
kancing_qty     integer
config_snapshot jsonb
catatan         text
updated_at      timestamptz
updated_by      text
```

#### `hpp_config`

```sql
key         text PK
label       text
nilai       integer
keterangan  text
updated_at  timestamptz
updated_by  text
```

#### `produksi_batch`

```sql
id               uuid PK
batch_no         text
kode_produk      text
nama_produk      text    -- TIDAK dipakai lagi, dihapus setelah go-live
tanggal_produksi date
total_kain       integer
sizes            jsonb   -- [{size, warna: [{warna, qty}]}]
bahan_dipakai    jsonb   -- [{nama_bahan, kode_bahan, satuan, jumlah}]
hpp_snapshot     jsonb
hpp_per_item     integer
catatan          text
sampel_id        uuid    -- rencana asal (tombol "Mulai Potong"), nullable
created_at       timestamptz
```

#### `ngorder_trip` (Jadwal Ngorder, tab "Jadwal" di halaman Ngorder)

```sql
id uuid PK, nama text, tanggal_mulai date, tanggal_selesai date,
daerah jsonb      -- ["Tegal","Brebes"]
peserta jsonb     -- ["Denny","Budi"]
modal_awal bigint, status text  -- "rencana"|"berjalan"|"selesai"|"batal"
sampel jsonb      -- [{kode, qty, terbagi}]
toko jsonb        -- [{toko_id, nama(snapshot), daerah, dikunjungi}]
biaya jsonb       -- [{id, tanggal, kategori, jumlah, catatan}]
catatan text, created_by_email text, created_at, updated_at
```

Fitur: `apps/admin/src/features/ngorder-jadwal/` (migrasi `supabase/migrations/20261004_ngorder_jadwal.sql`).

#### `toko_kunjungan` (Rencana Kunjungan Ngorder — bersama semua akun)

```sql
id uuid PK, toko_id uuid FK toko (cascade),
status text      -- "rencana" | "berlangsung" | "selesai" | "batal"
aktif boolean    -- true = masih di rencana; UNIQUE(toko_id) WHERE aktif
hasil text, request text, kesan text,  -- feedback kunjungan
dipilih_oleh_*, diubah_oleh_*, mulai_at, selesai_at, created_at, updated_at
```

Halaman Ngorder = tab Peta (default) / Jadwal / Blast; tab Daftar dihapus — daftar toko,
filter, ringkasan daerah, tambah/edit/hapus toko ada di sheet Peta ("Semua Toko").
Rencana disinkron lewat Supabase Realtime (`toko_kunjungan` + `toko`, `useNgorderRealtime`),
BUKAN localStorage. Keluarkan/kosongkan: baris tanpa catatan dihapus, yang bercatatan
diarsipkan (`aktif=false`) dan tampil di tab "Kunjungan" detail toko. Status "selesai"
otomatis set `toko.status_approach="sudah"` + kesan. Toko tanpa titik tetap bisa masuk
rencana; peta otomatis geocode toko tanpa titik (`useAutoGeocodeToko`, gagal →
`geocode_source="gagal"` supaya tidak diulang). Migrasi `supabase/migrations/20261021_toko_kunjungan.sql`.

#### `keep_orders` (Keep POS — barang disisihkan, belum dibayar)

```sql
id uuid PK, date date, created_at, updated_at, location text,
buyer_name text, buyer_hp text, pelanggan_id uuid,
items jsonb       -- format sama dgn sales.items
discount integer, total integer, catatan text,
status text       -- "aktif" | "lunas" | "batal"
paid_at timestamptz, created_by_email text, created_by_name text
```

Keep BUKAN penjualan: tidak mengurangi stok & tidak masuk laporan sampai dibayar.
Saat dibayar, POS membuat transaksi `sales` biasa (useCreateSale) lalu menandai
keep `lunas`. Edit keep: tombol "Edit" di daftar keep memuat isi keep ke cart kasir
(`useCart().loadKeep`, `editingKeep` dipersist di draft kasir); "Simpan Keep" meng-update
baris yang sama (`updateKeepOrder`), "Bayar" mencatat sale lalu menandai keep `lunas`.
Fitur: `apps/pos/src/features/keep/` (migrasi
`supabase/migrations/20261007_keep_orders.sql`). Struk keep TIDAK memuat cap
"BELUM LUNAS" (struk tampil seperti biasa); flag `sale.belum_lunas` hanya
dipakai di aplikasi.

`push_subscriptions.app` ("admin" | "pos"): notify-sale hanya mengirim ke
device POS (migrasi `20261007_push_subscriptions_app.sql`).

#### `sampel` — Produksi ulang
Kolom `is_repeat boolean`, `repeat_dari_id uuid` (products.id),
`repeat_dari_kode text` (products.kode) — migrasi
`supabase/migrations/20261008_sampel_repeat.sql`. Produksi ulang = model yang
sama (atau berubah sedikit) dengan BAHAN YANG BEDA. Yang disalin hanya modelnya:
foto produk ke `model_foto` dan catatan per bagian (`modelNotes`) dari rencana
terakhir dengan kode itu. Warna, ukuran, dan jumlah belum diketahui saat
merencanakan: jangan diminta, jangan jadi syarat simpan atau siap potong;
semuanya diisi di `CutPanel` saat memotong. Default langsung siap potong
(`approveRepeat`), atau "Bikin sampel dulu". Bahan baru berarti kode baru:
`suggestKode` menyarankan nomor berikutnya + huruf bahan, tetap bisa diganti;
hubungan ke model lama ada di `repeat_dari_kode`. HPP kode baru belum ada, jadi
simpan potongan memberi peringatan.

#### RPC `get_product_badges(p_days)` — lencana produk istimewa
Semua logika (terlaris, cepat habis, paling untung, margin tertinggi, hampir
habis, terbaru, kurang jalan) ada di database (`supabase/migrations/20261016_product_badges.sql`);
mengembalikan jsonb `{kode: kunci}`, satu kategori = satu produk. Frontend hanya
memanggil `fetchProductBadges` (`features/produk/api.ts`) → `useProductBadges`
dan menampilkan border/ikon dari `BADGE_META` (`features/produk/utils.ts`). JANGAN
hitung lencana di frontend.

#### Tabel bahan

- `bahan_pembelian` — pembelian bahan dari supplier
- `bahan_pinjam` — pinjam bahan, ada jatuh tempo dan status lunas
- `v_stok_bahan` — VIEW: agregasi masuk/keluar/sisa per bahan

---

## 7. Konvensi Kode

### Arsitektur Fitur (Vertical Slice)

**Page component = lean orchestrator.** `<Fitur>Page.tsx` di
`features/<fitur>/components/` hanya merangkai hook (`useFooQuery`,
`useFooDraftStore`, dst) + handler + render. Logic fetching/caching ada di
`queries.ts`, logic state client ada di `store.ts`, logic Supabase mentah
ada di `api.ts`. Page TIDAK PERNAH memanggil `supabase.from(...)` langsung.

```
features/foo/
  api.ts          ← fetchFoo(), createFoo() — pure async, no React, no hooks
  queries.ts       ← useFooQuery(), useCreateFooMutation() — bungkus api.ts dgn TanStack Query
  store.ts          ← useFooDraftStore — Zustand, HANYA kalau ada state client asli
  hooks.ts            ← export gabungan queries.ts + store.ts — SATU-SATUNYA yang diimpor komponen
  utils.ts             ← pure helpers (fmtRp, fmtDate, constants) — sama seperti pola lama
  components/
    FooPage.tsx          ← orchestrator: panggil hooks.ts, render FooCard/FooForm
    FooCard.tsx           ← tampilan satu item
    FooForm.tsx            ← form input
  index.ts                  ← barrel: export Page + hooks publik untuk router.tsx
```

Target maksimum per file: **~200 baris** (tetap berlaku, sekarang lebih
mudah dijaga karena fetching/state sudah keluar dari file Page).

### Dependency Inversion (WAJIB, lihat juga §4)

- Komponen (`components/*.tsx`) **HANYA** boleh `import` dari
  `features/<fitur-sendiri>/hooks.ts` atau `index.ts` fitur lain.
- Komponen **TIDAK PERNAH** `import` dari `api.ts`, `store.ts`, atau
  `queries.ts` siapa pun (termasuk fiturnya sendiri) — selalu lewat
  `hooks.ts`.
- `api.ts` BOLEH `import` dari `api.ts` fitur lain (komposisi lintas-fitur
  di layer yang sama — contoh nyata: `features/produk/api.ts`,
  `features/stok-opname/api.ts`, dan `features/produksi-*/api.ts` semuanya
  `import { logHistory } from "../history/api"` untuk audit log).
- Fitur boleh TIDAK punya `api.ts`/`queries.ts` sendiri kalau seluruh
  datanya sudah disediakan fitur lain — contoh nyata:
  `apps/admin/src/features/transfer/hooks.ts` tidak punya `api.ts` sama
  sekali, isinya cuma membungkus Zustand draft store, sementara data CRUD
  transfer diimpor langsung dari
  `@deera/shared/features/transfers/hooks`. Ini tetap valid karena
  komponen tetap hanya menyentuh `hooks.ts` (milik sendiri atau fitur lain)
  — tidak pernah melompat ke `api.ts`/Supabase langsung.

### Styling

- Tailwind CSS utility classes. Dark mode via class strategy (`html.dark`).
- **Design system Aurum.** Token warna/font ada di `packages/shared/styles/aurum-tokens.css`
  (light `:root`, dark `html.dark`) dan dipetakan ke kelas `aurum-*` di Tailwind tiap app:
  `bg-aurum-bg|surface|surface-raised`, `border-aurum-border`, `text-aurum-text|text-muted`,
  aksen `bg-aurum-accent` (+ `hover:bg-aurum-accent-hover`, `text-aurum-on-accent`),
  status `aurum-success|warning|danger` (+ varian `-soft` untuk latar). Status warna
  tidak pernah sendirian — selalu dengan ikon atau label.
- Pakai komponen bersama `@deera/shared/components/aurum` (Button dengan `loading`,
  Modal, ConfirmDialog, Tabs, PageHeader, Badge/StatusBadge, EmptyState/ErrorState, dst)
  sebelum membuat versi sendiri.
- **Warna = token, bukan hex.** **JANGAN** tulis `bg-[#...]` / hex di className; nilai JS
  (chart, style inline) pakai `THEME` dari `@deera/shared/lib/themeColors`. Pengecualian
  yang disengaja (literal): dokumen cetak/PNG (struk, surat jalan, WO, share card),
  ikon/canvas Google Maps, hijau WhatsApp `#25D366`, scrim `bg-black/xx`.
- Kelas lama `skin-*` sudah dihapus dari semua app (token dan kelasnya tidak ada lagi).
- Font: `font-display` (Fraunces) dan `font-body` (Manrope).

### React, Zustand, TanStack Query

- Function components dengan hooks. Tidak ada class components.
- File `.tsx` untuk komponen, `.ts` untuk `api`/`queries`/`store`/`hooks`/`utils`.
- `useState` LOKAL (tidak dibagi ke komponen lain, tidak persist) tetap
  `useState` biasa — Zustand bukan pengganti semua `useState`.
- State yang dibagi antar komponen dalam satu fitur, atau yang perlu
  persist (draft form, filter, tab aktif, modal visibility) → Zustand
  `store.ts`, diekspos lewat `hooks.ts`.
- Draft yang perlu tahan reload (`stok_opname_draft_v1`, `transfer_draft_v1`,
  dst) → Zustand `persist` middleware, BUKAN `localStorage.setItem/getItem`
  manual di komponen.
- Semua data dari Supabase → TanStack Query (`useQuery`/`useMutation` di
  `queries.ts`). Tidak ada lagi `useEffect` + `supabase.from(...).select()`
  manual di komponen, dan tidak ada lagi cache module-level manual.
- Mutation WAJIB `invalidateQueries` ke query key terkait setelah sukses.
- **Pengecualian yang disengaja** (jangan "perbaiki" ini — lihat
  `docs/architecture/architecture.md` §11.6 untuk alasan lengkap):
  - Inti offline-sync POS (`apps/pos/src/lib/sync.ts`, `lib/db.ts`,
    `hooks/useProducts.ts`) — TIDAK pakai TanStack Query, tetap Dexie +
    Promise lock + transaction atomik seperti sebelumnya.
  - `apps/pos/src/features/penjualan/hooks.ts` (CRUD sale) — sengaja TIDAK
    dibungkus `useQuery`/`useMutation` karena butuh urutan write yang
    strict (server-write-harus-sukses-sebelum-local-write) dan logika
    anti-resurrection yang berisiko kalau diserahkan ke model
    invalidate-and-refetch generik.

### Unit Test Mandate (WAJIB)

Setiap perubahan fitur **WAJIB** diikuti dengan update unit test yang terdampak.
Ini bukan opsional — test suite adalah bagian dari definisi "selesai".

- **Tambah fitur baru** → tambah test file baru (`api.test.js`,
  `hooks.test.js`, `utils.test.js`, `components/<Nama>.test.jsx`) di
  dalam folder fitur yang sama.
- **Edit logika** di `api.ts`, `queries.ts`, `hooks.ts`, atau `utils.ts`
  → update atau tambah test case yang mencerminkan perilaku baru.
- **Edit komponen** (`*.tsx`) → update test komponen terkait agar mock +
  assertion tetap akurat.
- **Hapus / rename export** → hapus atau rename test yang merujuk export
  tersebut.

Jalankan test suite sebelum dianggap selesai:

```bash
npm run test:admin    # atau test:pos / test:finance / test:catalog / test:shared
npm run test          # semua workspace sekaligus
```

Setiap workspace memiliki vitest config sendiri dengan environment `jsdom`
dan setup `test/setup.js`. Jangan jalankan `vitest run` tanpa `--config` —
hasilnya akan salah environment (node, bukan jsdom).

**Catatan penting saat menulis file (BERLAKU UNTUK SEMUA FILE, BUKAN HANYA TEST):**
- **JANGAN PERNAH** gunakan Windows file tools (`Edit`/`Write`) untuk menulis ke path
  Linux mount — ini menyebabkan silent truncation tanpa error apapun.
- Selalu tulis via **Python** atau **bash heredoc** ke path Linux
  (`/sessions/.../mnt/deeraindonesia/...`).
- Setelah menulis, verifikasi dengan `tail -5 <path>` bahwa file tidak terpotong.
- Gunakan `./scripts/check-truncation.sh` untuk scan massal jika ragu.

### Import Path

```js
// Shared package — selalu lewat hooks.ts fitur, bukan path lama
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useProductsQuery } from "@deera/shared/features/products/hooks";
import { supabase } from "@deera/shared/lib/supabase"; // HANYA boleh dari api.ts, tidak pernah dari komponen

// Lokal (dalam satu app) — barrel fitur lain
import { ProduksiRecordPage } from "../produksi-record"; // dari router.tsx
import { logHistory } from "../history/hooks";            // dari api.ts fitur lain (lihat §7 Dependency Inversion)

// Dalam fitur sendiri
import { useTransferDraftStore } from "./store";          // hanya dari hooks.ts, TIDAK dari komponen
```

### Naming

- Komponen: PascalCase (`ProductForm`, `BatchCard`, `TransferPage`)
- Fitur (folder): kebab-case (`produksi-bahan`, `stok-opname`, `product-detail`)
- File layer fitur: selalu nama tetap `api.ts`, `queries.ts`, `store.ts`,
  `hooks.ts`, `utils.ts`, `index.ts` — jangan diberi nama lain supaya
  konsisten dicari di semua fitur.
- Hooks/store export: camelCase dengan prefix `use` (`useProductsQuery`,
  `useTransferDraftStore`, `useCreateTransferMutation`)
- Utils: camelCase dengan suffix `Utils` kalau berdiri sendiri di luar
  fitur (`bepUtils.ts`), atau langsung `utils.ts` di dalam folder fitur.

---

## 8. Arsitektur Per App

### apps/catalog

- **Publik** — tidak butuh auth. Data diambil langsung dari Supabase anon.
- Halaman utama: dua foto per baris (`CatalogGrid`) dengan chip saring sekali tap.
  Tampilan satu foto penuh (`CatalogSlides`, snap-scroll) dibuka lewat tombol di
  bar atas; pilihannya di `useCatalogViewStore`.
- Bintang = pilih model. `AskFavoritesBar` di `features/favorites/` mengirim semua
  kode yang dibintangi ke WhatsApp toko dalam satu pesan.
- Dipecah jadi 3 fitur utama: `features/product-catalog/` (grid, slide, sold-out
  stamp, modal "Visit Us"), `features/product-detail/` (`/code/:kode`), dan
  `features/market/` (halaman lapak `/pasar/:slug`).
- Produk: `useProductsQuery()` dari `@deera/shared/features/products/hooks`
  (TanStack Query, ganti module-level cache lama). Sold-out:
  `useSoldOutSet()` di `features/product-catalog/hooks.ts`.
- Modal "Visit Us": `useVisitUsModalStore` (Zustand + `persist`, key
  `deera-catalog-visit-us`) — bukan `localStorage` manual lagi.
- Gambar via Cloudinary dengan auto-format (WebP/AVIF).
- Filter produk: hanya produk dengan `image` yang tampil di katalog.
- SEO: judul & deskripsi dibuat di `src/shared/lib/seo.js`, data lapak di `src/shared/lib/markets.js`.
  Dipakai bersama oleh aplikasi, `middleware.js` (HTML untuk crawler), dan `api/sitemap.js`; jangan ditulis ulang di satu tempat saja.
- Detail produk (`/code/:kode`): tampilkan video (tag `<video>`) jika ada, foto jika tidak.

### apps/admin

- **Auth required** — semua route protected via `ProtectedRoute`
  (`shared/components/ProtectedRoute.tsx`).
- SPA dengan TanStack Router. Base route `/` (tanpa prefix `/admin`).
- Fitur: lihat folder `apps/admin/src/features/` (sumber kebenaran).
- Produk mendukung **upload video** via Cloudinary — field `video` di tabel `products`.
- WA share dari ProductCard (`shareProductViaWA` di `features/produk/utils.ts`): coba video dulu, lalu foto, lalu teks-only. BUKAN dari ProductDetailModal.
- HPPShareModal diwire di ProduksiHPPPage via `onShare` prop pada HPPCard — tombol "↑" di setiap HPPCard.
- **Audit log**: setiap perubahan produk, transfer, stok, produksi dicatat
  ke `product_history` lewat `logHistory()` — diekspor dari
  `features/history/api.ts` (dipanggil dari `api.ts` fitur lain) dan dari
  `features/history/hooks.ts` (dipanggil dari komponen, lihat §7).
- Draft autosave (stok opname, transfer) lewat Zustand `persist` di
  `store.ts` masing-masing fitur, BUKAN `localStorage` manual.
- Tema gelap/terang via `@deera/shared/features/theme/hooks` (Zustand + persist).
- Navigasi bawah via `shared/components/AdminBottomNav.tsx`; isi menu di `shared/nav.ts` (`NAV_GROUPS`).
- **Laporan > Pasar** menampilkan BEP harian per pasar (BEP per hari, hari rugi, biaya pasar per hari, laba setelah biaya)
  dari RPC `analytics_bep_harian` (`buildBepHarian` di `features/analytics/utils.ts`); biaya `lokasi_pasar_biaya` yang 0 → `DEFAULT_BIAYA_PASAR`.

### apps/pos

- **Offline-first** — IndexedDB via Dexie sebagai cache lokal. Bagian ini
  **TIDAK** ikut migrasi TanStack Query — lihat §7 "Pengecualian yang
  disengaja" dan `docs/architecture/architecture.md` §9–11.6 untuk alasan lengkap.
- Auth required (Supabase Auth).
- Fitur: lihat `apps/pos/src/features/`; `penjualan` (CRUD sale) termasuk pengecualian non-TanStack-Query.
- **Routing**: TanStack Router (lihat §5). Menu di `shared/components/PosNav.tsx`
  pakai `Link` — refresh tidak reset ke halaman default.
- Sync strategy (tidak berubah dari sebelum refactor):
  1. Load dari IndexedDB (cache) → tampil segera
  2. Sync dari Supabase → update IndexedDB → re-render
  3. Realtime listener (debounced 600ms) untuk perubahan `stok_warna`
  4. `visibilitychange` listener sebagai backup
  5. Nota yang belum terkirim dicoba lagi tiap menit (`App.tsx`)
- **Pelanggan yang dibuat/diubah offline** ditandai `sync_state` di Dexie dan dikirim lewat `lib/pelangganSync.ts`
  sebelum notanya: id dari HP dipakai apa adanya, kecuali server sudah punya orang yang sama (nama sama, no HP dan
  alamat tidak bertentangan). `saveSaleWithStok` membereskan pembeli yang tidak ada di server (23503) sendiri; kalau
  pembelinya tetap ditolak, nota dikirim dengan nama saja. Pembeli tidak boleh menahan nota.
- Simpan/edit/hapus transaksi ke server lewat RPC `create_sale_with_stok`, `update_sale_with_stok`,
  `delete_sale_with_stok` (migrasi `20261224_sales_simpan_stok_satu_langkah.sql`): baris `sales` dan
  stok berubah dalam SATU transaksi database. Jangan insert `sales` lalu `apply_stok_adjustments`
  terpisah — kalau langkah kedua gagal, stok server tidak berkurang (stok kelebihan). Kirim/batal keep
  (stok saja) wajib online dan error server diteruskan ke kasir.
  `stok_adjustments` yang tersimpan = potongan yang benar-benar terjadi (`apply_stok_adjustments_tercatat`,
  permintaan asli di `delta_diminta`), jadi hapus/edit mengembalikan jumlah itu saja. Kalau stok warna
  kurang, server mengambil dari warna lain kode+ukuran yang sama di lokasi itu (stok terbanyak dulu,
  `warna_diminta` = warna di nota). Server menolak qty < 1 (`pos_cek_qty`).
- **KRITIS**: `syncStok()` di `lib/sync.ts` menggunakan:
  - Shared Promise lock (cegah fetch ganda)
  - Dexie transaction atomik untuk clear+bulkPut (cegah race condition)
- Lokasi pasar otomatis berdasarkan hari (`marketDay.ts`).
- Struk (`shared/components/Struk.tsx` + `StrukContent.tsx`): print via
  `window.print`, download PNG via `html-to-image` (toPng, pixelRatio 3),
  share via Web Share API / WA fallback, print Bluetooth via
  `shared/hooks/useTsplPrinter.ts`.
  Tombol **Print** mencetak GAMBAR struk (`printImageBle`): struk di-capture jadi PNG →
  raster 1-bit (Dithering/Biner) → TSPL `BITMAP` (`shared/lib/tsplImage.ts`) → BLE dengan
  `writeBleFast` (write-without-response, paket 180 byte, auto-turun kalau ditolak).
  Percepatan cetak gambar: hanya pita berisi yang dikirim (`buildImageTspl({trim:true})`
  / `findBands`), koneksi BLE dipakai ulang (putus otomatis 60 dtk idle) dan printer
  yang pernah dipilih disambung lewat `navigator.bluetooth.getDevices()` tanpa dialog
  (id di `deera-bt-printer-id`). Kecepatan kirim tetap (paket 180 byte, tanpa jeda; pilihan
  Normal/Turbo dihapus — Turbo 244 byte tidak mencetak). Struk kontinu yang panjang dipecah
  jadi beberapa job (`splitRows`, maks ±200 KB/job) karena buffer halaman printer terbatas
  (struk >±3370 baris terpotong). Antar job dikirim `SET TEAR OFF` (job terakhir `SET TEAR ON`) supaya printer tidak menyuap kertas ±7 mm ekstra di sambungan. Progres tampil sebagai overlay di atas struk.

### apps/finance

- **Auth required** — `ProtectedRoute` dari `shared/components/`.
- SPA dengan TanStack Router. Base route `/`.
- Fitur (lihat `apps/finance/src/features/`): `auth`, `dashboard`, `karyawan`, `gajian` (terbesar — 18
  komponen: form per tim Potong/Jahit/CMT/Finishing/QC/Kreatif + tab
  Ringkasan + share PNG/WA), `kasbon`, `pettycash`, `pengaturan`.
- `/gajian/:id` adalah route dinamis untuk halaman detail satu periode
  gajian (`GajianDetailPage`).
- Navigasi bawah via `shared/components/FinanceBottomNav.tsx`, layout
  konsisten lewat `shared/components/FinanceLayout.tsx`.

---

## 9. Business Logic Penting

### Lokasi Pasar (marketDay.ts)

```
Senin (1), Kamis (4) → Cideng
Jumat (5)            → Tegalgubug
Hari lain            → Gudang
```

### Format Kode Produk

```
D-{nomor}-{kode_bahan}
Contoh: D-07-OSK, D-82-SFN
```

### Ukuran Produk (SIZE_PRESETS)

```
Midi        (LD 110, PB 130)
Midi Jumbo  (LD 120, PB 130)
Gamis       (LD 110, PB 140)
Gamis Jumbo (LD 120, PB 140)
```

### Workflow Transfer Stok

```
1. Buat transfer (admin) → status: pending → stok BELUM berubah
2. Generate surat jalan (PDF/print)
3. Approve (admin lain) → stok berpindah atomik → status: approved
4. ATAU Reject → status: rejected, dengan alasan
Edit/hapus hanya untuk status: pending.
```

**Transfer Tanpa Warna** (`TransferForm.tsx`, tab "Per Warna" / "Tanpa Warna
(Total)" — SELALU tampil, termasuk saat edit/duplicate, dan BOLEH DICAMPUR
dalam satu transfer yang sama, bukan mode eksklusif): dipakai utk kirim
stok ke pasar (Cideng/Tegalgubug) tanpa perlu breakdown per-warna di sisi
asal — jadi SO lengkap per-warna cukup di Gudang saja. Tab "Tanpa Warna"
menggabungkan baris per-warna jadi satu baris per kode+size (disembunyikan
kalau kode+size itu cuma punya 1 warna — tidak ada gunanya digabung); qty
di-cap ke jumlah gabungan semua warna yang tersedia di lokasi asal DIKURANGI
qty yang sudah dipilih via tab Per Warna utk kode+size yang sama (supaya
tidak ada yang "dijanjikan" dobel). Item yang dikirim: `{kode, size,
warna: "_", qty, aggregate: true}`. Saat di-approve (`approve_transfer`
RPC, migrasi `20261203_transfer_tanpa_warna.sql`), qty itu dipotong dari
AGREGAT semua baris warna kode+size di lokasi asal (warna dgn stok
terbanyak dipotong duluan), dan SELURUHNYA masuk sbg baris warna `_` di
lokasi tujuan. Campuran aman karena RPC memproses item transfer satu per
satu secara berurutan terhadap stok yang live — item per-warna duluan akan
sudah mengurangi stok sebelum item aggregate menghitung sisanya. Item
warna `_` LAMA tanpa flag `aggregate` (sisa Stok Opname yang belum dibagi
warna) tetap lewat jalur exact-match satu baris seperti sebelumnya — tidak
ada perubahan perilaku. Saat ada penjualan di lokasi tujuan dgn warna real
dan stok warna itu sendiri kurang, POS otomatis ambil sisanya dari stok `_`
ini (`splitPendingAdjustments`, `apps/pos/src/features/penjualan/hooks.ts`,
sudah ada sebelum fitur ini) — jadi stok "tanpa warna" otomatis "dapat
warna" saat terjual.

### Workflow Produksi

```
1. Rencana & Sampel: "+ Rencana" pilih Model baru (cukup foto atau bahan) atau Ulang model lama.
   Empat tahap: Rencana → Sampel → Siap potong → Dipotong, satu tombol langkah berikutnya per kartu.
   Tahap pindah lewat tombol itu, bukan lewat cetak Work Order. Work Order tersimpan sendiri
   (`useWorkOrder`); ketuk foto → pilih bagian → potongan foto terambil (`PhotoMarker`).
   Ukuran sampel dikosongkan saat sampel diterima supaya tidak terbawa ke ukuran potong
2. "Potong" mengisi kode, ukuran, warna, jumlah, tukang di detail rencana (`CutPanel`, `useCutPlan`);
   simpan → batch dengan sampel_id, kartu jahit terbuat, rencana pindah ke Dipotong.
   Batch juga bisa dibuat langsung di Batch Produksi
3. Jahit Tim Sendiri: kartu dibagikan ke penjahit (jahit-assign, karyawan_id + assigned_at, status
   tetap belum_assign), lalu disetor (status ready_finishing). Kartu yang dikirim ke CMT
   (cmt_jahit_kirim_id) tidak tampil di papan ini. Scan kartu memilih sendiri: Bagikan atau Setor
   Gajian Jahit (Finance): memilih penjahit langsung mengisi kartu yang sudah disetor dan belum
   digaji (action jahit-setoran); tombol "Ambil setoran" mengulang, scan tetap bisa
4. Batch baru langsung mengisi stok Gudang begitu disimpan (trigger di `produksi_batch`,
   `20270101_production_fills_stock.sql`); ubah/hapus batch cuma memindahkan selisihnya. Yang sudah
   ditransfer atau terjual dari Gudang dianggap sudah dicek. Sisanya "belum dicek" sampai
   "Masukkan ke Stok Gudang" di Gajian (cuma mencocokkan, tidak menambah lagi) atau Hitung Stok.
   Catatannya di `batch_stock`. Batch sebelum file itu dipasang (`stock_on_save` false) tetap masuk
   stok lewat Gajian. Harga jual via Edit Produk
```

### Kalkulasi HPP

- Konfigurasi default di tabel `hpp_config` (harga kancing satuan, upah jahit default, dll)
- Template per produk di `hpp_template`, tersimpan dengan snapshot config saat dibuat
- Qty bahan dihitung via konversi satuan: `calcQtyPerBaju()` di `hppUtils.ts`
- Satuan ukur bisa berbeda dari satuan beli (cm vs meter, dsb)
- Bahan dipakai bareng semua kode di satu gelaran. Gelar tambahan buat satu kode disimpan di baris bahan
  kode itu saja (`extra_spreads`, atau `is_extra_spread` kalau bahannya beda); `qty_per_baju` dan `subtotal`
  baris itu sudah termasuk gelar tambahannya. Pisah dan gabungnya di `produksi-hpp/extraSpread.ts`

### Stok Opname

**Hitung per produk** (`apps/admin/src/features/stok-opname/`):

- Pilih **lokasi dulu** (Gudang/Cideng/Tegal); semua hitungan berlaku untuk satu lokasi.
- Daftar produk menampilkan total di lokasi itu + status ○ belum / ✓ sudah / ⚠ selisih
  dan progres "N/total dihitung". Status dipersist di Zustand `stok_opname_session_v1`
  (`store.ts`), bisa di-reset lewat "Mulai sesi baru".
- Tap produk → `ProductCountSheet` (modal penuh): per ukuran isi angka tiap warna, ATAU
  isi **Total dulu, warna menyusul**. Kolom kosong = belum dihitung (nilai sistem tetap).
  Sisa yang belum dibagi ke warna disimpan di baris `warna = "_"` (produk berwarna) dan
  ditandai "⚠ belum masukin warna"; mengisi warna belakangan mengurangi sisa itu
  (`computeSizeCount` di `utils.ts`).
- Langkah "Periksa" menampilkan selisih (sistem → hitung) sebelum **Simpan**; tiap produk
  disimpan sendiri lewat `saveStokOpname` (upsert `stok_warna`) — tidak ada draft besar.
- Panduan 3 langkah (`GuideCard`) untuk anggota tim baru, bisa ditutup.
- Setelah simpan, Supabase Realtime mengirim notifikasi ke POS → debounce 600ms → sync stok.
- POS: stok efektif sebuah warna = stok sendiri + sisa `_` yang masih bebas
  (`getEffectiveStokWarna`); saat transaksi, kekurangan stok warna diambil dari `_` lewat
  `splitPendingAdjustments` (features/penjualan/hooks.ts) → tercatat sbg `stok_adjustments`
  warna `_`, jadi edit/hapus transaksi otomatis benar. Mode gabungan 3 lokasi &
  EditSaleModal belum memakai stok efektif.

**Reject finishing** (`finishing_reject`) dihitung juga di Buku Potongan (kolom Reject) dan angka "buku" di
Hitung Stok (`takeRejectsOff`), supaya tidak kelihatan kurang.

**Benarkan Stok Massal** (`apps/admin/src/features/benarkan-stok/`, route `/stok-opname/benarkan-stok`,
link di header Stok Opname): versi semua produk dari tombol "Benarkan Stok ke N" di detail produk.
Rumus sama (stok seharusnya = Produksi − Reject finishing (`finishing_reject`, kosong kalau tabelnya
belum ada) − (Terjual − Retur + Dikirim), per ukuran; retur dari baris `sales`
type `retur`, `fetchReturRows` + `sumReturBySize` di `features/produk`) dan rencana potong sama
(`planKoreksiStok`): dipotong RATA antar warna, satu pcs demi satu pcs dari warna yang paling kelebihan
dibanding pola Buku Potongan (`buildTargetWarna`: expected_stok − reject − terjual − dikirim per warna). Kalau ada
warna berstok tanpa baris buku potong, pola diabaikan dan warna yang stoknya paling banyak dipotong duluan.
Gudang dulu, lokasi lain hanya kalau Gudang kurang. Stok `_` dipertahankan sebanyak kekurangan warna lain. Ukuran yang Terjual + Dikirim
sudah melebihi Produksi hanya ditampilkan sbg "perlu dicek manual". Saat simpan, stok tiap ukuran
dicek ulang; kalau berubah sejak dibuka, ukuran itu dilewati. Disimpan lewat `applyKoreksiStok`
(riwayat `koreksi-stok`, snapshot `sumber: "benarkan-stok-massal"`). Terjual/Dikirim diambil per kode
lewat RPC yang sama dgn detail produk (paralel 6), tanpa RPC/migrasi baru.
Pilihan "Potong stok dari": **Gudang saja** (default; `planKoreksiStok(rows, deficit, { hanyaGudang: true })`,
stok pasar tidak disentuh, sisa jadi `sisaKurang` utk dicek manual) atau **Gudang, lalu pasar**. Tiap
ukuran langsung menampilkan diambil dari lokasi & warna mana (`ringkasAmbil`, mis. "Gudang −3: HITAM 2, PUTIH 1"),
di daftar maupun di layar "Periksa sebelum simpan".

---

## 10. File-File Kritis

| File                                                              | Keterangan                                              |
| ------------------------------------------------------------------ | -------------------------------------------------------- |
| `apps/pos/src/lib/sync.ts`                                        | syncStok() dengan Dexie transaction + Promise lock — **TIDAK disentuh refactor** |
| `apps/pos/src/hooks/useProducts.ts`                               | Offline-first hook, debounce realtime — **TIDAK disentuh refactor** |
| `apps/pos/src/lib/db.ts`                                          | Dexie schema, stok_warna key: `[kode+size+warna]` — **TIDAK disentuh refactor** |
| `apps/pos/src/features/penjualan/hooks.ts`                        | CRUD sale — **sengaja TIDAK** pakai useQuery/useMutation, lihat §7 |
| `apps/pos/src/shared/components/StrukContent.tsx`                 | Konten visual struk (di-capture ke PNG)                 |
| `packages/shared/features/transfers/{api,queries,hooks}.ts`        | Transfer CRUD (TanStack Query) — dipakai langsung oleh `apps/admin/src/features/transfer/` |
| `apps/admin/src/features/history/api.ts`                            | logHistory() — diimpor `api.ts` fitur lain utk audit log  |
| `apps/admin/src/features/history/hooks.ts`                          | logHistory() + useHistory() + useDeleteHistory() — public surface utk komponen |
| `apps/admin/src/features/history/utils.ts`                          | ACTION_META, getMeta, groupByDate                         |
| `apps/admin/src/features/produksi-hpp/utils.ts`                     | calcQtyPerBaju, fetchConfig, calcTotal                     |
| `packages/shared/lib/constants.ts`                                 | SIZE_PRESETS, buildKode, formatHarga                       |
| `packages/shared/lib/marketDay.ts`                                  | Logika lokasi pasar per hari                                |
| `packages/shared/lib/storeInfo.ts`                                  | Info toko (nama, WA, rekening)                               |
| `packages/shared/lib/queryClient.ts`                                | Factory `createAppQueryClient()` — dipakai semua `main.tsx`  |
| `apps/finance/src/features/gajian/components/*.tsx`                 | 6+ form tim gajian + tab Ringkasan + share ringkasan PNG/WA   |
| `apps/admin/src/features/transfer/components/TransferForm.tsx`      | Seri penuh, accordion ringkasan; draft autosave via `../store.ts` |
| `apps/admin/src/features/transfer/store.ts`                         | Zustand draft transfer, `persist` key `transfer_draft_v1`        |
| `apps/admin/src/features/stok-opname/store.ts`                      | Zustand sesi stok opname (lokasi + produk sudah dihitung), `persist` key `stok_opname_session_v1` |
| `apps/admin/src/features/produksi-hpp/components/ProduksiHPPPage.tsx` | Template HPP + Kalkulator cepat (slider)                          |
| `apps/admin/src/features/produksi-hpp/components/HPPShareModal.tsx`    | Share HPP sebagai PNG — di-trigger dari HPPCard (onShare)           |
| `apps/admin/src/features/produksi-hpp/components/HPPShareCard.tsx`     | Card HPP untuk di-capture ke PNG (aggregate bahan, no subtotal)     |
| `apps/admin/src/features/produk/utils.ts`                               | `shareProductViaWA(product)` — coba video dulu, lalu foto            |

---

## 11. Environment Variables

Setiap app membutuhkan `.env` dengan:

```env
# Supabase
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...

# Cloudinary (admin & pos saja, untuk upload)
VITE_CLOUDINARY_CLOUD_NAME=deera-cloudname
VITE_CLOUDINARY_UPLOAD_PRESET=deera-preset

# Google Maps (admin saja, fitur Peta di Ngorder — geocoding + Directions API
# utk urutan kunjungan toko; billing account + free credit bulanan, BUKAN
# tanpa biaya seperti OSM/Nominatim yang dipakai sebelumnya. JANGAN commit
# key asli ke repo.)
VITE_GOOGLE_MAPS_API_KEY=AIza...
```

---

## 12. Supabase Realtime Setup

Agar POS menerima update stok secara realtime, pastikan SQL ini sudah dijalankan:

```sql
ALTER TABLE stok_warna REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE stok_warna;
```

---

## 13. Hal yang JANGAN Dilakukan

- **Jangan** tambah validasi `mainImage` wajib di ProductForm — foto bersifat opsional.
- **Jangan** gunakan `window.confirm` — buat modal konfirmasi sendiri (PWA context).
- **Jangan** panggil `db.stok_warna.clear()` dan `db.stok_warna.bulkPut()` sebagai dua await terpisah — selalu bungkus dalam `db.transaction("rw", ...)`.
- **Jangan** tambah stok langsung di ProductForm — gunakan halaman Stok Opname.
- **Jangan** gunakan CSS grid atau `<table>` untuk konten yang perlu responsif di mobile — gunakan flex wrap.
- **Jangan** simpan state ke `localStorage` MANUAL (`setItem`/`getItem` langsung) di komponen React — kalau perlu persist, gunakan Zustand `store.ts` + middleware `persist` fitur tersebut (lihat §7). `useState` murni tanpa persist tetap boleh.
- **Jangan** gunakan prefix route `/admin` di apps/admin — base route sudah `/`.
- **Jangan** gunakan state tab di POS — navigasi halaman via route (`/`, `/penjualan`, `/pelanggan`, `/laporan`, `/riwayat`).
- **Jangan** taruh logika bisnis (fetch Supabase, kalkulasi) di komponen Page — fetch ada di `api.ts`/`queries.ts`, kalkulasi murni di `utils.ts` fitur tersebut.
- **Jangan** import `api.ts`, `store.ts`, atau `queries.ts` siapa pun langsung dari komponen — komponen HANYA boleh import dari `hooks.ts` atau `index.ts` fitur (Dependency Inversion, lihat §4 & §7).
- **Jangan** bungkus inti offline-sync POS (`lib/sync.ts`, `lib/db.ts`, `hooks/useProducts.ts`) atau `features/penjualan` dengan TanStack Query — ini pengecualian yang disengaja, lihat §7 dan `docs/architecture/architecture.md` §11.6.
- **Jangan** gunakan `toISOString()` untuk menyimpan/membandingkan tanggal lokal — gunakan `localDateStr()` (getFullYear/getMonth/getDate).
- **Jangan** simpan `const` di antara import — deklarasikan setelah semua import selesai.
- **Jangan** pre-fill field tambahan manual gajian — init dengan `useState("")`; nominal tersimpan jadi placeholder, kosong = tetap, 0 = hapus (`apps/finance/src/features/gajian/DECISIONS.md` §13).
- **Jangan** kasih saran tambah stok/restock sebuah kode di layar mana pun — bahannya sekali potong, jadi kode yang habis tidak bisa ditambah (`apps/admin/src/features/analytics/DECISIONS.md`).
- **Jangan** share produk ke WA dari ProductDetailModal atau ProductShareModal — share dilakukan dari ProductCard (ikon WA) via `shareProductViaWA` di `features/produk/utils.ts`.
- **Jangan** hitung subtotal bahan per-item di HPPShareCard — gunakan pendekatan agregat: `biayaBahan = total_hpp − sum(non_bahan_costs)` untuk menghindari inflasi dari motif qty.
- **Jangan** gunakan Windows file tools (`Edit`/`Write`) untuk menulis file apapun ke path Linux mount — ini menyebabkan **silent truncation**. Selalu tulis via Python atau bash heredoc, verifikasi dengan `tail -5`. Gunakan `./scripts/check-truncation.sh` untuk scan massal.

- **Jangan** menulis komentar di kode. Kalau benar-benar perlu (alasan yang tidak terlihat dari kodenya), cukup SATU baris pendek — tanpa tanggal, tanpa "permintaan Denny", tanpa riwayat perubahan (itu tempatnya git commit / `DECISIONS.md`).

---

## 14. Pola yang Harus Diikuti

### Menambah Fitur Baru (Vertical Slice)

```bash
# 1. Buat folder fitur
mkdir -p apps/<app>/src/features/<nama-fitur>/components

# 2. api.ts — Supabase mentah, pure async, TIDAK ada import React
# 3. queries.ts — bungkus api.ts dengan useQuery/useMutation + queryKeys
# 4. store.ts  — (opsional) Zustand, HANYA kalau ada state client asli
# 5. hooks.ts  — re-export dari queries.ts (+ store.ts) — public surface
# 6. utils.ts  — (opsional) pure helpers
# 7. components/<Fitur>Page.tsx — orchestrator, hanya panggil hooks.ts
# 8. index.ts  — barrel: export { default as <Fitur>Page } + hooks publik

# 9. Daftarkan route di src/router.tsx, import HANYA dari index.ts fitur:
#    import { <Fitur>Page } from "./features/<nama-fitur>";

# 10. Tambahkan link di shared/components/<App>BottomNav.tsx jika perlu
```

Lihat fitur existing yang representatif sebagai referensi konkret:
`apps/admin/src/features/produksi-bahan/` (fitur lengkap dengan api/queries/
hooks/utils/banyak komponen) atau `apps/admin/src/features/transfer/`
(fitur yang sengaja tanpa `api.ts` sendiri karena delegasi ke
`@deera/shared/features/transfers`, lihat §7).

### Menggunakan TanStack Query di `queries.ts`

```js
// features/foo/queries.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchFoo, createFoo } from "./api";

export const fooKeys = { all: ["foo"], list: (filter) => ["foo", filter] };

export function useFooQuery(filter) {
  return useQuery({ queryKey: fooKeys.list(filter), queryFn: () => fetchFoo(filter) });
}

export function useCreateFooMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFoo,
    onSuccess: () => qc.invalidateQueries({ queryKey: fooKeys.all }),
  });
}
```

### Menggunakan Zustand untuk Draft Autosave di `store.ts`

```js
// features/foo/store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useFooDraftStore = create(
  persist(
    (set) => ({
      draft: {},
      save: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
      clear: () => set({ draft: {} }),
    }),
    { name: "foo_draft_v1" } // key localStorage — pertahankan nama lama kalau migrasi dari draft existing
  )
);
```

Komponen TIDAK PERNAH `import { useFooDraftStore } from "./store"` langsung
— wajib lewat `hooks.ts` (lihat contoh nyata
`apps/admin/src/features/transfer/hooks.ts` dan
`apps/admin/src/features/stok-opname/store.ts`).

### Menambah Audit Log

`logHistory` dipanggil dari dua tempat berbeda tergantung pemanggilnya:

```js
// Dari api.ts fitur LAIN (layer yang sama — komposisi lintas-fitur):
import { logHistory } from "../history/api";

// Dari KOMPONEN (lewat public surface, Dependency Inversion):
import { logHistory } from "../../history/hooks"; // atau "../../history" (index.ts)

await logHistory({
  action: "nama-aksi", // string identifier (lihat ACTION_META di features/history/utils.ts)
  category: "produk", // "produk" | "transfer" | "stok" | "produksi"
  kode: produk.kode,
  nama: produk.kode, // produk tidak punya nama, cukup kode
  snapshot: payloadSetelah, // state SETELAH
  before: payloadSebelum, // state SEBELUM (opsional)
});
```

### Komponen Modal

Semua modal menggunakan **pola full-screen di mobile** (bottom-sheet, tapi mengisi penuh layar):

```jsx
{/* Outer overlay */}
<div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
  <div className="absolute inset-0" onClick={onClose} />
  {/* Container: h-[100dvh] di mobile, max-h di desktop */}
  <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
    {/* Header — flex-shrink-0 agar tidak ikut scroll */}
    <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
      <h2>...</h2>
      <button onClick={onClose}>×</button>
    </div>
    {/* Body — scrollable */}
    <div className="flex-1 overflow-y-auto p-4">{/* content */}</div>
    {/* Footer actions — flex-shrink-0 */}
    <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">...</div>
  </div>
</div>
```

Aturan:
- **Jangan** gunakan `max-h-[X]` tanpa `h-[100dvh] md:h-auto` di mobile — modal akan terpotong.
- Header & footer: `flex-shrink-0` (tidak ikut scroll).
- Body: `flex-1 overflow-y-auto`.
- Border mobile: `border-t-2` (atas saja); desktop: `md:border-2` (semua sisi).

### BackToTop di Halaman dengan Scroll Internal

```jsx
// Jika scroll di element (bukan window):
const scrollRef = useRef(null);
<div ref={scrollRef} className="overflow-y-auto">...</div>
<BackToTop scrollEl={scrollRef} />

// Jika scroll di window:
<BackToTop />
```

### Menambah Halaman Baru di Admin

```tsx
// 1. Buat fitur baru (lihat "Menambah Fitur Baru" di atas):
//    apps/admin/src/features/nama-halaman/{api,queries,hooks,utils}.ts
//    + components/NamaHalamanPage.tsx + index.ts

// 2. Daftarkan route di apps/admin/src/router.tsx (tanpa prefix /admin),
//    lazy-load dari barrel fitur, lalu masukkan ke routeTree:
const namaHalamanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nama-halaman",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/nama-halaman"), "NamaHalamanPage"),
  ),
});

// 3. Tambahkan ke menu di apps/admin/src/shared/nav.ts (NAV_GROUPS) jika perlu
```

### Menambah Sub-Komponen di Fitur Produksi

```
apps/admin/src/features/produksi-<modul>/
  api.ts                 ← fetch/insert/update/delete Supabase utk modul ini
  queries.ts               ← useQuery/useMutation
  hooks.ts                   ← public surface
  utils.ts                     ← fmtRp, fmtDate, inputCls, labelCls, dll
  components/
    <Modul>Page.tsx               ← orchestrator
    <Modul>Card.tsx                ← tampilan satu item (expandable)
    <Modul>Form.tsx                 ← form add/edit
  index.ts
```
