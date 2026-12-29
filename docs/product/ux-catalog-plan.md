# Rencana UX Catalog — katalog pembeli yang lebih ringkas

> Dibuat 2026-12-24 atas permintaan Denny: cek "kabel kusut" di semua app.
> Status: **disetujui Denny 2026-12-25** (jawaban di §7). Belum ada kode yang diubah.
> Ikut [pedoman bersama](ux-pedoman-bersama.md). Belum ada kode yang diubah.
>
> Sumber: kode `apps/catalog/src` di branch `refactor`. Catalog dipakai
> pembeli dan reseller (publik, tanpa login), sudah warna Aurum sejak
> November.

---

## 1. Ringkasan

Catalog paling sederhana dan sudah enak dilihat (geser per produk), tapi:

1. **Jendela "Visit Us" muncul sendiri setiap hari** saat pertama membuka,
   menghalangi pembeli.
2. **Tidak ada tombol WhatsApp di halaman geser.** Pembeli harus membuka
   detail produk dulu (3-4 langkah untuk bertanya).
3. **Filter dan Cari tersembunyi di menu ☰.** Hasil cari menggulir ke
   produk, bukan membuka detail (5+ langkah sampai detail).
4. **Bahasa campur**: Visit Us, Best Seller (di sebelah "Terlaris"), Sold
   out, SHARE PRODUK, LOADING..., Filter.
5. **Satu aksi, beberapa nama**: "Tanya via WhatsApp" dan "Hubungi via
   WhatsApp"; menu "Cara Order" tapi jendelanya "Info Pembelian" / "Cara
   Order Grosir".
6. **Error teknis tampil ke pembeli** di 2 halaman.
7. **"Hapus Semua" favorit tanpa konfirmasi.**
8. **Tombol WhatsApp dan Bagikan muncul dua kali** di detail produk.
9. **Huruf kapital dengan jarak lebar di hampir semua teks**, sulit dibaca.
10. **Komponen buatan sendiri**: 5 modal sendiri, tidak memakai komponen
    Aurum bersama; nomor WhatsApp ditulis ulang di 3 file; "DEERA © 2025"
    sudah lewat tahunnya.
11. **Aksesibilitas**: hanya 1 modal punya peran dialog, tombol Escape hanya
    menutup menu, galeri foto tidak bisa digeser dengan panah keyboard.

---

## 2. Peta Catalog sekarang

| Halaman | Path | Isi |
| --- | --- | --- |
| Katalog | `/catalog` | Geser vertikal satu produk per layar: lencana, stempel habis, kode, nama, ukuran, foto seri warna, info grosir, bintang favorit; menu ☰ (Filter, Cari, Favorit, Cara Order, Visit Us); penghitung "N / total"; tombol kembali ke atas |
| Detail | `/code/:kode` | Kode, nama, favorit, WA dan bagikan (atas), bahan, ukuran, warna, seri warna, info grosir, "Tanya via WhatsApp", "SHARE PRODUK", sebelumnya/selanjutnya, galeri + lightbox |
| Favorit | `/favorit` | Daftar favorit, "Share N Produk", "Hapus Semua" |

Modal: Filter (bahan, ukuran), Cari, Info Pembelian, Visit Us (muncul
sendiri sekali sehari), galeri foto. Alamat lama (`/s`, `/j/:id`, `/t/:code`)
dialihkan diam-diam ke katalog; `/q/:kode` (QR) ke detail.

---

## 3. Susunan baru

### 3.1 Halaman geser

- Di tiap produk: tombol kecil **"Tanya"** (WhatsApp, pesan sudah berisi
  kode produk) di samping bintang favorit (keputusan C2).
- Bar tipis di atas: **[Cari] [Filter]** terlihat langsung; menu ☰ tetap
  untuk Favorit, Cara Order, Kunjungi Toko.
- Hasil cari: pilihan "Lihat di katalog" (gulir) dan "Buka detail".
- Penghitung posisi dan tombol kembali ke atas tetap.

### 3.2 Detail produk

- Satu tombol utama **"Tanya via WhatsApp"** dan satu "Bagikan"; ikon dobel
  di atas dihapus.
- Urutan informasi tetap: foto · kode & nama · ukuran · warna · info grosir
  · tombol.

### 3.3 Jendela dan pesan

- "Kunjungi Toko" (dulu Visit Us) muncul sendiri hanya sekali (keputusan C1).
- Error: "Katalog belum bisa dimuat. Periksa internet lalu coba lagi."
  dengan tombol "Coba Lagi"; detail teknis hanya ke log.
- "Hapus Semua" favorit minta konfirmasi.
- Tahun di jendela toko otomatis tahun berjalan.

---

## 4. Istilah Catalog

| Sekarang | Usulan |
| --- | --- |
| Visit Us | Kunjungi Toko |
| Best Seller | Terlaris |
| Sold out, HABIS | Habis |
| SHARE PRODUK, Share N Produk | Bagikan, Bagikan N Produk |
| Hubungi via WhatsApp | Tanya via WhatsApp |
| Cara Order / Info Pembelian / Cara Order Grosir | Cara Order Grosir |
| LOADING... | Memuat... (dengan kerangka gambar) |
| Filter | Filter (sudah umum) |

(keputusan C3: semua bahasa Indonesia)

---

## 5. Pola komponen

- Modal Filter, Cari, Cara Order, Kunjungi Toko, galeri → `Modal` Aurum
  (peran dialog, Escape menutup, fokus terkunci di dalam).
- Tombol → `Button` Aurum; lencana → `Badge`.
- Nomor WhatsApp dan alamat toko dari `storeInfo` bersama.
- Hex langsung (17 tempat) diganti token Aurum, kecuali hijau WhatsApp.
- Huruf kapital hanya untuk label kecil (pedoman §3).

---

## 6. Urutan pengerjaan

| Tahap | Isi |
| --- | --- |
| **1. Pesan dan istilah** | Istilah §4, error ramah, konfirmasi hapus favorit, tahun otomatis, nomor WA dari `storeInfo`. |
| **2. Komponen bersama** | 5 modal → `Modal` Aurum, tombol → `Button`, aksesibilitas (Escape, panah di galeri). |
| **3. Halaman geser** | Tombol "Tanya" per produk, bar Cari/Filter, hasil cari bisa buka detail. |
| **4. Detail dan Favorit** | Tombol dobel dihapus, susunan rapi. |
| **5. Sapu bersih** | Hex dan huruf kapital, cek daftar §8 pedoman, cek kecepatan muat di HP. |

---

## 7. Keputusan Denny (Catalog, 2026-12-25)

C1: **A** (Kunjungi Toko muncul sekali untuk pengunjung baru). C2: **A** (tombol "Tanya" di tiap produk). C3: **A** (semua bahasa Indonesia).

Pilihan yang ditimbang:

### Pertanyaan C1 — Jendela "Kunjungi Toko" yang muncul sendiri

- **A. Muncul sekali saja untuk pengunjung baru, setelah itu hanya dari
  menu** — pembeli langsung bisa melihat produk. Kekurangan: pembeli lama
  tidak diingatkan alamat toko.
- **B. Tetap sekali sehari** seperti sekarang.
- **C. Tidak pernah muncul sendiri.**

**Rekomendasi: A.**

### Pertanyaan C2 — Tombol WhatsApp di halaman geser

- **A. Tambah tombol kecil "Tanya" di tiap produk** — pembeli bertanya
  dalam 1 ketukan, pesan sudah berisi kode produk. Kekurangan: tampilan
  geser sedikit lebih ramai.
- **B. Tetap hanya di detail produk.**

**Rekomendasi: A.**

### Pertanyaan C3 — Bahasa di Catalog

- **A. Semua bahasa Indonesia** (Kunjungi Toko, Terlaris, Habis, Bagikan) —
  sama dengan app lain, jelas untuk semua pembeli. Kekurangan: kehilangan
  kesan "Visit Us" yang mungkin sengaja dipilih untuk merek.
- **B. Pertahankan beberapa kata Inggris untuk kesan merek** (Visit Us,
  Best Seller), sisanya Indonesia.

**Rekomendasi: A.**
