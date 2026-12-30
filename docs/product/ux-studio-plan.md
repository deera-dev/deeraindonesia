# Rencana UX Studio — buat foto yang lebih runtut

> Dibuat 2026-12-24 atas permintaan Denny: cek "kabel kusut" di semua app.
> Status: **disetujui Denny 2026-12-25** (jawaban di §7). Belum ada kode yang diubah.
> Ikut [pedoman bersama](ux-pedoman-bersama.md). Belum ada kode yang diubah.
>
> Sumber: kode `apps/studio/src` di branch `refactor`,
> `docs/reports/audit-report-m7-studio.md`. Fungsi AI (Edge Function) tidak
> diubah oleh rencana ini.

---

## 1. Ringkasan

Studio dipakai tim kreatif untuk membuat foto produk dengan AI, kolase, dan
konten Instagram. Kodenya rapi per file (tidak ada file di atas 400 baris),
tapi alurnya terpecah:

1. **8 link menu sejajar di atas** (Dashboard, Models, Poses, Presets,
   Generate, Generate Bebas, History, Konten), tanpa kelompok, dan
   terpotong di HP.
2. **Bahasa campur**: menu Inggris, judul halaman Indonesia ("History" vs
   "Riwayat", "Presets" vs "Perpustakaan Gaya", "Content Studio" vs
   "Konten"). Beberapa isian harus ditulis dalam bahasa Inggris.
3. **Alur buat foto terputus**: model dipilih sebelum produk (terbalik dari
   cara berpikir "produk apa?"), dan setelah selesai hanya ada tombol "Buat
   set baru" tanpa tautan ke hasilnya. Staff harus pindah ke History, cari
   produk, pilih set, lalu gulir ke bawah daftar untuk melihat detail.
4. **Ada ±8 pintu untuk membuat foto AI** di 3 halaman (Generate, Generate
   Bebas, Generate ulang, Tambah Warna Seri, Lineup Warna, Foto Marketing
   AI, Foto Gabungan Produk, Poster, Reel).
5. **Detail hasil foto padat**: sampai 5 tombol di atas, dan tiap tombol
   membuka panel di halaman yang sama; beberapa panel bisa terbuka sekaligus
   dan menumpuk.
6. **Dua kata untuk menerbitkan**: "Publish ke Katalog" dan "Terbitkan ke
   Instagram". Halaman Konten bilang Instagram belum dipindah, tapi tombol
   "Terbitkan ke Instagram" tetap muncul.
7. **Belum Aurum**: tema gelap dan kit komponen sendiri (Button, Card,
   Badge, Field, ConfirmDialog) yang menduplikasi komponen Aurum bersama.
8. **Error mentah** tampil di 59 tempat; loading hanya teks "Memuat...".
9. **Tombol ikon tanpa label** (±8 tombol edit/hapus di Model, Pose, Gaya)
   tidak terbaca pembaca layar.

---

## 2. Peta Studio sekarang

| Menu | Path | Isi |
| --- | --- | --- |
| Dashboard | `/` | Salam, 4 angka bulan ini, rincian biaya, perlu perhatian, aktivitas, model aktif (hanya baca, tanpa tombol) |
| Models | `/models` | Tambah/edit/nonaktifkan model |
| Poses | `/poses` | Pose per model, tandai pose belakang |
| Presets | `/presets` | Tab Background, Aksesoris, Pin Brand |
| Generate | `/generate` | 6 bagian di satu halaman panjang: Model & Pose, Produk, Foto Flat-Lay, Seri Warna, Background & Aksesoris, Ringkasan → "Buat Foto" → layar progres |
| Generate Bebas | `/generate-bebas` | Prompt + rasio → "Generate", riwayat sendiri |
| History | `/history` | Cari, produk belum pernah dibuatkan foto, daftar set, detail set (di bawah daftar) dengan panel Tambah Warna Seri, Kolase 2 Foto, Lineup Warna, Pindah Produk, Publish ke Katalog, Generate ulang |
| Konten | `/content` | Jadwal sebulan, buat konten (pilih produk, foto, alat foto, format, tema, caption AI, hashtag), kartu konten |

Alur dari produk sampai foto di katalog: ±10 langkah di 2 halaman tanpa
sambungan; konten Instagram halaman ketiga dengan ±6 langkah lagi.

Dobel atau mirip: Models dan Poses selalu dipakai berpasangan tapi beda
halaman; riwayat Generate Bebas terpisah dari History; kolase Studio dan
bagikan/unduh kolase di Admin (PR #197).

---

## 3. Susunan baru

### 3.1 Menu (5, bar bawah di HP, sidebar di komputer)

| Menu | Isi |
| --- | --- |
| **Beranda** | Angka bulan ini, saldo fal.ai, **perlu tindakan** (produk yang belum punya foto, set yang gagal, konten terjadwal hari ini), tombol cepat "Generate Foto Produk" |
| **Generate** | Generate Produk · Generate Bebas |
| **Hasil Foto** | Semua hasil (set produk dan foto bebas) dengan cari dan filter |
| **Konten** | Jadwal, konten baru, draf |
| **Bahan Foto** | Model & Pose (satu halaman, pose di bawah modelnya) · Gaya (Background, Aksesoris, Pin Brand) |

Tombol profil: nama akun, mode gelap/terang, Keluar.

### 3.2 Alur Foto Produk (satu halaman)

Revisi 26 Des 2026 (Denny: alur lebih singkat, teks lebih sedikit). Stepper 5
langkah dihapus; semua di satu halaman, dari atas ke bawah:

1. **Produk** — cari produk jadi atau sampel, pilih warna utama.
2. **Foto flat-lay** — cuma warna utama yang muncul: Depan, Belakang, lalu foto
   detail yang selalu kebuka (tanpa Detail Leher). Warna lain masuk lewat
   "Tambah warna" kalau dipilih (Denny, 30 Des 2026).
3. **Model & pose** — model dan pose terakhir yang dipakai sudah terpilih;
   ganti model langsung memilih pose depan pertama.
4. **Gaya & Seri** — dilipat, ringkasannya terlihat (mis. "Background
   otomatis · 1 aksesoris").
5. **Bar bawah** — "N foto · Rp X" atau "Belum: produk, foto depan, ..." dan
   tombol "Generate" (konfirmasi biaya tetap ada).

Ketukan produk jadi sampai mulai: ±13 → ±7 (±6 kalau model/pose sama).

Setelah selesai: **langsung membuka halaman hasil set itu**, dengan tombol
"Pasang di Katalog".

### 3.3 Detail hasil foto

Halaman sendiri (bukan di bawah daftar) dengan tab: **Foto · Warna Seri ·
Kolase · Jejer Warna**. Satu tombol utama "Pasang di Katalog", aksi lain
(Pindah Produk, Generate Ulang) di menu "⋯". Hanya satu panel terbuka pada satu
waktu. Ada tombol "Unduh" per foto.

### 3.4 Konten

Revisi 26 Des 2026: satu panel tanpa langkah. Pilih produk, lalu Format, Tema,
foto (foto utama sudah terpilih) dan alat foto (Poster, Marketing, Gabungan)
tampil di bawahnya. Caption dan catatan dilipat; kalau caption masih kosong,
tombol "Buat Caption & Simpan" membuat caption AI lalu menyimpan draft
sekaligus. Ketukan: ±8 → ±4. Tombol di kartu konten bertulisan: "Ubah",
"Salin Caption", "Posting ke Instagram" (hanya kalau sudah tersambung), hapus
di "⋯".

---

## 4. Istilah Studio

| Sekarang | Usulan |
| --- | --- |
| Dashboard | Beranda |
| Generate / Generate ulang | Generate / Generate Ulang (tetap, keputusan Denny) |
| Generate Bebas | Generate Bebas (tetap) |
| History | Hasil Foto |
| Models, Poses | Model & Pose |
| Presets, Perpustakaan Gaya | Gaya |
| Prompt | Deskripsi |
| Publish ke Katalog | Pasang di Katalog |
| Terbitkan ke Instagram | Posting ke Instagram |
| Lineup Warna | Jejer Warna |
| Kolase 2 Foto, Foto Gabungan Produk | Kolase |
| Content Studio | Konten |
| Dipublish | Terpasang |
| flat-lay, SKU, fal.ai | tetap, dengan "?" penjelasan |

Hanya keluarga kata "Generate" yang tetap (keputusan Denny); istilah lain mengikuti bahasa sehari-hari.

---

## 5. Pola komponen

- Pindah ke Aurum **tema gelap** (sesuai keputusan Aurum: gelap = wajah
  utama Catalog dan Studio), memakai komponen bersama. Kit sendiri
  (`shared/components/ui`) dihapus setelah halaman pindah.
- Studio memakai Tailwind v4 sendiri; token Aurum (`aurum-tokens.css`) dan
  komponen bersama tetap bisa dipakai lewat CSS bersama.
- Loading pakai kerangka (skeleton) untuk daftar foto, bukan teks
  "Memuat...".
- Semua tombol ikon diberi label; `ConfirmDialog` Aurum (sudah punya peran
  dialog dan tombol Escape).

---

## 6. Urutan pengerjaan

| Tahap | Isi |
| --- | --- |
| **1. Kerangka** | `AppShell` Studio (5 menu, bar bawah HP), token dan font Aurum gelap, tombol profil. |
| **2. Hasil Foto** | Daftar + halaman detail bertab, satu tombol utama, unduh. (Paling sering dibuka setelah membuat foto.) |
| **3. Generate** | Alur 5 langkah, langsung ke hasil, Generate Bebas di menu yang sama. |
| **4. Konten** | Alur bertahap, tombol bertulisan. |
| **5. Bahan Foto + Beranda** | Model & Pose satu halaman, Gaya, Beranda dengan perlu tindakan. |
| **6. Sapu bersih** | Hapus kit lama dan warna lama, `friendlyError` di 59 tempat, cek daftar §8 pedoman. |

---

## 7. Keputusan Denny (Studio, 2026-12-25)

S1: tim memakai **"Generate"**, jadi Generate, Generate Ulang dan Generate Bebas tetap; istilah lain (Hasil Foto, Gaya, Pasang di Katalog, Deskripsi) tetap bahasa sehari-hari. S2: **A** (5 menu, alur 5 langkah mulai dari produk, langsung ke hasil).

Pilihan yang ditimbang:

### Pertanyaan S1 — Istilah Studio

- **A. Bahasa sehari-hari** (Buat Foto, Hasil Foto, Gaya, Pasang di
  Katalog) — sama dengan app lain, mudah untuk staff baru. Kekurangan: tim
  kreatif yang sudah terbiasa "Generate" perlu menyesuaikan.
- **B. Tetap istilah yang biasa dipakai tim** (Generate, Preset, Prompt,
  Publish), hanya dibuat konsisten.

**Rekomendasi: A**, kecuali tim kreatif sehari-hari memang bilang
"Generate".

### Pertanyaan S2 — Menu dan alur buat foto

- **A. 5 menu (§3.1), alur Foto Produk 5 langkah dimulai dari produk, dan
  langsung ke hasil setelah selesai** — runtut, tidak perlu mencari hasil.
  Kekurangan: alur lama satu halaman panjang berubah total.
- **B. Tetap 8 menu dan satu halaman panjang, hanya diberi warna Aurum dan
  menu bisa digeser di HP.**

**Rekomendasi: A.**
