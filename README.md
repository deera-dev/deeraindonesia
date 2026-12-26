# Deera Indonesia — Monorepo

Sistem manajemen bisnis fashion (gamis/mukena) Deera Indonesia — **5 aplikasi** dalam satu monorepo npm workspaces.

| App         | Path             | URL                  | Deskripsi                                    |
| ----------- | ---------------- | -------------------- | -------------------------------------------- |
| **Catalog** | `apps/catalog`   | catalog.deera.id     | Katalog publik, snap-scroll, tanpa login     |
| **Admin**   | `apps/admin`     | admin.deera.id       | Manajemen produk, stok, transfer, produksi   |
| **POS**     | `apps/pos`       | pos.deera.id         | Kasir offline-first, laporan, pelanggan      |
| **Finance** | `apps/finance`   | finance.deera.id     | Gajian, kas, kasbon, pettycash               |
| **Studio**  | `apps/studio`    | —                    | Foto produk dengan AI (model, pose, preset)  |

Kode bersama (Supabase client, auth, produk, stok, tema, toast) ada di `packages/shared` dan diimpor sebagai `@deera/shared`.

---

## Cara Menjalankan

```bash
# Install semua dependensi (dari root monorepo)
npm install

# Jalankan satu app (pilih salah satu)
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

# Build semua sekaligus
npm run build:all
```

---

## Teknologi

| Layer     | Teknologi                                              |
| --------- | ------------------------------------------------------ |
| Bahasa    | TypeScript (strict)                                    |
| Frontend  | React 19 + Vite + Tailwind CSS (v3; Studio v4)         |
| Routing   | TanStack Router                                        |
| Data      | TanStack Query v5 (fetch/cache) + Zustand v5 (state)   |
| Backend   | Supabase (PostgreSQL + Auth + Realtime + RLS)           |
| Offline   | Dexie.js (IndexedDB, khusus POS)                       |
| Gambar    | Cloudinary CDN (auto WebP/AVIF)                        |
| Lint      | Biome                                                  |
| Monorepo  | npm workspaces + Vertical Slice Architecture           |
| Deploy    | Vercel (per-app)                                       |

---

## Struktur Folder

```
deeraindonesia/
├── apps/
│   ├── catalog/     # Katalog publik (tanpa login)
│   ├── admin/       # Panel manajemen (butuh login)
│   ├── pos/         # Kasir offline-first (butuh login)
│   ├── finance/     # Keuangan & gajian (butuh login)
│   └── studio/      # Foto produk AI (butuh login)
├── packages/
│   └── shared/      # @deera/shared — auth, produk, stok, tema, toast, komponen Aurum
├── scripts/
│   └── check-truncation.sh   # Deteksi file sumber yang truncated/rusak
├── .husky/
│   └── pre-commit            # Blok commit jika ada file truncated, lalu lint-staged (Biome)
├── supabase/
│   ├── migrations/           # Migration SQL
│   └── functions/            # Edge Functions
├── CLAUDE.md                 # Panduan kodebase untuk AI assistant
└── README.md
```

Setiap app menggunakan **Vertical Slice Architecture** — kode dikelompokkan per fitur:

```
apps/<app>/src/features/<nama-fitur>/
  api.ts        ← Supabase mentah, pure async
  queries.ts    ← TanStack Query (useQuery/useMutation)
  store.ts      ← Zustand (state client, opsional)
  hooks.ts      ← PUBLIC SURFACE — komponen hanya import dari sini
  utils.ts      ← Pure helpers
  components/   ← Page, Card, Form (.tsx)
  index.ts      ← Barrel export
```

---

## Database (Supabase)

| Tabel               | Isi                                                                   |
| ------------------- | --------------------------------------------------------------------- |
| `products`          | Produk: kode, nama, bahan, variants (size+harga), gambar, video       |
| `stok_warna`        | Stok per `(kode, size, warna)` × 3 lokasi (gudang/cideng/tegalgubug)  |
| `sales`             | Transaksi & retur + `stok_adjustments` JSONB                          |
| `transfers`         | Mutasi stok antar lokasi (pending → approved/rejected)                |
| `pelanggan`         | Database pembeli                                                      |
| `product_history`   | Audit log semua perubahan produk, stok, transfer, produksi            |
| `produksi_batch`    | Record batch produksi (sizes, bahan, HPP per item)                    |
| `hpp_template`      | Template HPP per produk                                               |
| `expected_stok`     | Target stok setelah batch produksi                                    |

---

## Logika Pasar (Market Day)

Lokasi stok aktif ditentukan otomatis berdasarkan hari transaksi:

| Hari              | Lokasi     |
| ----------------- | ---------- |
| Senin & Kamis     | Cideng     |
| Jumat             | Tegalgubug |
| Hari lain         | Gudang     |

---

## Testing

```bash
# Jalankan test per workspace
npm run test:admin
npm run test:pos
npm run test:finance
npm run test:catalog
npm run test:shared
npm run test:studio

# Semua workspace sekaligus
npm run test
```

Framework: **Vitest + React Testing Library**, environment jsdom.
Setiap workspace punya `vitest.config.js` dan `test/setup.js` sendiri.

---

## Cek Integritas File (Anti-Truncation)

File sumber yang ditulis via Windows file tool ke Linux mount bisa **silent truncated**.
Gunakan script ini untuk mendeteksi file rusak sebelum deploy:

```bash
# Scan semua file sumber
./scripts/check-truncation.sh

# Scan hanya file yang di-git-add (otomatis dijalankan saat pre-commit)
./scripts/check-truncation.sh --staged
```

Git pre-commit hook terpasang otomatis via Husky saat `npm install` (lihat
`.husky/pre-commit`) — commit akan **diblok otomatis** jika ada file yang
truncated/broken, sebelum `lint-staged` (Biome) berjalan.

---

## SQL Migrations

File migration ada di `supabase/migrations/`, diberi nama dengan tanggal
(`YYYYMMDD_nama.sql`) dan dijalankan berurutan. Edge Functions ada di
`supabase/functions/`.

---

## Design System (Aurum)

Semua app memakai design system **Aurum**: token warna dan font di
`packages/shared/styles/aurum-tokens.css` (tema terang di `:root`, gelap di
`html.dark`), kelas Tailwind `aurum-*` (`bg-aurum-surface`, `text-aurum-text`,
`border-aurum-border`, `bg-aurum-accent`, dst), dan komponen bersama di
`packages/shared/components/aurum` (Button, Modal, ConfirmDialog, Tabs,
PageHeader, dst). Font: Fraunces (`font-display`) dan Manrope (`font-body`).
Dark mode via `class` strategy — toggle via `@deera/shared/features/theme`.

Kelas lama `skin-*` masih tersisa di beberapa halaman Admin dan akan dihapus
setelah halaman itu pindah ke Aurum.
