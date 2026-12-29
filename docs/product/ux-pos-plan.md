# Rencana UX POS — kasir yang lebih rapi

> Dibuat 2026-12-24 atas permintaan Denny: cek "kabel kusut" di semua app.
> Status: **disetujui Denny 2026-12-25** (jawaban di §7).
> Ikut [pedoman bersama](ux-pedoman-bersama.md).
> Dikerjakan (branch `refactor`): tahap 0 #240, tahap 1 #246 + #249, tahap 2
> #252 + #266 (ubah transaksi dipecah), tahap 3 #255, tahap 4 #258, tahap 5
> #261, tahap 6 sebagian (jendela lama dan panel warna Kasir ke `Modal`
> bersama). Sisa: Keuangan dan BEP dihapus dari POS setelah Admin › Laporan
> siap (`LaporanBep` masih jendela sendiri); uji di hari pasar.
>
> Sumber: kode `apps/pos/src` di branch `refactor` (setelah PR #227: layar
> Kasir, header dan menu bawah sudah warna Aurum), `docs/reports/audit-report-m6-pos.md`.
> Belum dicek di HP dalam keadaan login.
>
> **Batas penting:** inti offline (`lib/sync.js`, `lib/db.js`,
> `hooks/useProducts.js`) dan simpan penjualan (`features/penjualan`) tidak
> diubah oleh rencana ini. Semua perubahan di sini hanya tampilan, susunan
> dan teks.

---

## 1. Ringkasan

POS dipakai kasir setiap hari di pasar, di HP, sering di bawah matahari.
Alur jual dasarnya cepat (±5 ketukan), tapi di sekitarnya kusut:

1. **Kasir melihat data pemilik.** HPP tampil di setiap baris produk, dan
   Laporan berisi untung, margin, utang bahan, modal produksi dan BEP.
2. **Menu "Laporan" berganti nama sendiri** sesuai sub-tab yang terakhir
   dibuka ("Transaksi", "BEP", "Pasar"). 7 sub-tab tersembunyi di dropdown.
3. **"Riwayat" bukan riwayat penjualan.** Isinya catatan perubahan semua app
   (termasuk HPP dan bahan dari Admin). Daftar penjualan sebenarnya ada di
   Laporan › Transaksi.
4. **Fitur penting jadi link kecil**: Keep dan Tukar Tambah berupa teks
   kecil bergaris bawah; diskon dan kosongkan keranjang hanya ikon.
5. **Satu transaksi punya 6 tombol** di kartunya (Lihat Struk, Edit, Retur,
   Share Foto, Surat Jalan, hapus). Retur bisa dari 4 tempat, struk dari 4
   tempat.
6. **Tampilan campur**: Kasir sudah Aurum, tapi modal Keep dan Struk yang
   dibuka dari Kasir masih gaya lama. 20 modal buatan sendiri, ±18 gaya
   tombol utama, 4 bentuk filter tanggal.
7. **Pesan untuk developer dan error mentah** tampil ke kasir ("pastikan
   migrasi keep_orders sudah dijalankan", "jalankan
   supabase-migration-bep-lokasi.sql"), plus 5 `alert()`.
8. **Tanggal "hari ini" salah sebelum jam 07.00 WIB** di 12 tempat (pakai
   jam UTC).
9. **Layar izin notifikasi** mengunci app (tetap wajib, keputusan Denny), tapi penjelasannya belum jelas untuk kasir.
10. **Status sinkron di dua tempat** (header dan spanduk Kasir), detailnya
    tidak terlihat di HP.

Usulan inti: menu 4 (Kasir, Penjualan, Pelanggan, Laporan), satu halaman
Penjualan dengan detail transaksi sebagai satu-satunya pintu aksi, laporan
keuangan pemilik dipindah dari POS ke Admin (keputusan POS-1), Keep dan Tukar Tambah
jadi tombol jelas, semua modal pakai komponen Aurum bersama.

---

## 2. Peta POS sekarang

| Menu (HP) | Path | Isi | Modal |
| --- | --- | --- | --- |
| Kasir | `/` | Pilih pasar, Gabungan, Teks/Foto, Tukar Tambah, Keep, cari produk, pilih ukuran → warna, keranjang, diskon, pembeli, Bayar/Keep, struk | 8 (pilih warna, tukar tambah, kosongkan, daftar keep, lokasi keep, struk, ubah harga) |
| (nama sub-tab) | `/laporan` | 7 sub-tab: Transaksi, Ringkasan, Keuangan, Stok, Pembeli, Pasar, BEP | 10 (struk, foto cantik, surat jalan, detail, retur, hapus, edit 837 baris, riwayat pelanggan, biaya pasar) |
| Pelanggan | `/pelanggan` | Cari, tambah, edit, hapus, riwayat belanja | 2 + form satu halaman |
| Riwayat | `/riwayat` | Catatan perubahan (`product_history`) dari semua app | 0 |

Header: DEERA, status Online/Offline + ↻, tombol tema, Keluar. Sebelum
masuk: layar izin notifikasi (wajib) dan login.

Alur jual: buka app → lokasi otomatis dari hari pasar → cari → ketuk
ukuran → pilih warna (+ per warna atau "Seri Penuh") → "Tambah ke Pesanan"
→ (diskon) → (nama pembeli) → Bayar → struk (Print / Simpan / Share).

Fitur dobel atau mirip:

| Pekerjaan | Ada di |
| --- | --- |
| Lihat struk | Kartu transaksi, detail transaksi, riwayat pelanggan, daftar keep |
| Retur | Kartu transaksi, detail transaksi, riwayat pelanggan, Tukar Tambah |
| Status sinkron | Header dan spanduk Kasir |
| Singkatan lokasi | Dua peta GD/CD/TG terpisah (`WarnaPanel`, `LocationQtyRow`) |
| Pelanggan | POS dan Admin (tabel sama, tampilan beda) |
| Pilih tanggal | Dropdown (Laporan), chip (Riwayat, Tukar Tambah), tombol (Pasar) |

Kode mati: `laporan/components/LaporanRiwayat.tsx`, `MetricCard.tsx`
(tidak dipakai di mana pun).

---

## 3. Susunan baru

### 3.1 Menu bawah (4, tetap namanya)

| Menu | Isi |
| --- | --- |
| **Kasir** | Jual, Keep, Tukar Tambah |
| **Penjualan** | Daftar transaksi + detail (struk, retur, edit, foto, surat jalan, hapus) dan daftar Keep |
| **Pelanggan** | Daftar, tambah/edit, riwayat belanja (membuka detail transaksi yang sama) |
| **Laporan** | Ringkasan hari/periode (omset, pcs, transaksi, terlaris), Pasar, Stok terjual, Pembeli. Isi keuangan pemilik pindah ke Admin (keputusan POS-1), tetap di POS sampai versi Admin siap. |

Tombol profil (pojok kanan atas, sama dengan semua app): nama kasir,
Mode gelap/terang, **Pengaturan Printer** (dipindah dari ikon gerigi di
struk), Riwayat Perubahan (hanya catatan penjualan, pelanggan, stok),
Keluar.

### 3.2 Header Kasir

- Kiri: **lokasi aktif selalu terlihat**, misalnya "Cideng · otomatis".
  Ketuk untuk ganti; kalau diganti manual tertulis "Cideng · diganti
  manual" dengan tombol "Kembalikan".
- Kanan: satu tanda status data: hijau "Tersimpan", kuning "3 belum
  terkirim", merah "Gagal kirim". Ketuk membuka detail dan tombol "Kirim
  ulang" (detail sekarang tersembunyi di HP).
- Spanduk di bawah header maksimal satu, urutan penting: gagal kirim →
  sedang mengedit keep → tukar tambah aktif → lokasi manual.

### 3.3 Layar Kasir

- Baris tombol di atas daftar produk: **[Keep (2)] [Tukar Tambah] [Stok
  Semua Lokasi]** sebagai tombol bertulisan, bukan link kecil.
- Daftar produk: harga satu format (`Rp 150.000`), "Habis" untuk stok
  kosong, HPP tidak tampil (keputusan POS-1).
- Pilih warna: tetap lembar dari bawah (sudah bagus), singkatan lokasi dari
  satu sumber.
- Keranjang: tombol **"Diskon"** bertulisan, "Kosongkan" bertulisan dengan
  konfirmasi, tombol bawah selalu sama: **[Keep] [Bayar]**.
- Struk: tombol **[Print] [Unduh Gambar] [Kirim]**, pengaturan printer
  pindah ke profil.

### 3.4 Penjualan

- `PageHeader` "Penjualan", `PeriodPicker` (Hari ini · 7 hari · Bulan ini
  · Pilih tanggal), tab **Transaksi | Keep**.
- Kartu transaksi: pembeli, jam, total, jumlah pcs, status "Belum
  terkirim" kalau ada. Tombol hanya **[Struk]** dan **[⋯]**.
- Ketuk kartu → **detail transaksi** (satu-satunya tempat): Struk, Kirim
  Foto, Surat Jalan, Retur, Ubah, Hapus. Riwayat pelanggan dan daftar keep
  membuka detail yang sama.
- Form Ubah Transaksi (837 baris) dipecah: ubah barang, ubah pembeli dan
  diskon, simpan.

### 3.5 Laporan

- `Tabs` biasa (bukan dropdown, nama menu tidak berubah): Ringkasan ·
  Pasar · Stok · Pembeli.
- Keuangan, BEP, untung, margin, utang bahan: pindah ke Admin › Laporan (keputusan POS-1). **Tetap di POS sampai halaman yang sama siap dan dicoba di Admin › Laporan**; baru setelah itu dihapus dari POS.

### 3.6 Sebelum masuk

- Login: "Nama pengguna", "Kata sandi", "Masuk".
- Izin notifikasi: **tetap wajib** (keputusan Denny). Layarnya dibuat jelas dan ramah: kenapa perlu (pemberitahuan penjualan dan keep), satu tombol besar "Izinkan Notifikasi", dan kalau terblokir, langkah bergambar untuk membukanya di pengaturan HP, plus tombol "Saya sudah mengizinkan, cek lagi".

---

## 4. Istilah POS

Mengikuti [pedoman bersama §6](ux-pedoman-bersama.md#6-bahasa-sama-di-semua-app).

| Sekarang | Usulan |
| --- | --- |
| Pesanan (keranjang) | Keranjang |
| Gabungan | Stok Semua Lokasi |
| GD / CD / TG | Gudang / Cideng / Tegalgubug |
| Online / Offline / Sync / pending / belum tersync | Tersimpan / Tidak ada internet / Belum terkirim / Kirim ulang |
| Share, Share Foto Cantik | Kirim, Kirim Foto |
| Simpan (struk PNG) | Unduh Gambar |
| History (Laporan Pasar) | Sebelumnya |
| TSPL / ESC/POS, Dithering / Biner | Printer label / Printer struk, Halus / Tajam (di Pengaturan Printer) |
| Riwayat (menu) | Riwayat Perubahan (pindah ke profil) |
| Keep, Retur, Tukar Tambah, Struk, Seri Penuh, Omset, HPP, BEP | tetap (keputusan POS-4) |

---

## 5. Pola komponen

Sama dengan [pedoman bersama §4](ux-pedoman-bersama.md#4-komponen-bersama-dari-pr-224).
Catatan khusus POS:

- Kasir (PR #227) sudah memakai warna Aurum tapi belum komponen bersama.
  Tahap 1 mengganti tombol dan modal di Kasir dengan `Button`, `Modal`,
  `ConfirmDialog` supaya modal yang dibuka dari Kasir (Keep, Struk) ikut
  seragam.
- Tombol minimal 44 px, teks harga dan total besar, kontras tinggi (dipakai
  di bawah matahari). Tema terang tetap bawaan.
- Tidak ada `alert()`; diganti `ConfirmDialog` atau toast.

---

## 6. Urutan pengerjaan

Digabung dengan Aurum POS (M6) yang sedang berjalan, supaya tiap layar
disentuh sekali.

| Tahap | Isi |
| --- | --- |
| **0. Perbaikan cepat** | Tanggal "hari ini" pakai jam lokal di 12 tempat (bug, sebaiknya juga ke `master`), hapus pesan developer, `friendlyError` untuk semua pesan error, ganti 5 `alert()`, hapus 2 file mati. |
| **1. Kerangka + Kasir** | `AppShell` POS: header dengan lokasi dan status data, menu 4, tombol profil (Keluar, tema, printer, riwayat perubahan). Kasir pakai komponen bersama, tombol Keep/Tukar Tambah/Stok Semua Lokasi, spanduk satu-satu. |
| **2. Penjualan** | Halaman baru dari Laporan › Transaksi: daftar, detail sebagai satu pintu aksi, struk, retur, ubah transaksi dipecah, tab Keep. |
| **3. Struk dan printer** | Modal struk pakai komponen bersama, Pengaturan Printer di profil. |
| **4. Pelanggan** | Komponen bersama, form jadi modal, riwayat membuka detail transaksi. |
| **5. Laporan** | Tab biasa (Ringkasan, Pasar, Stok, Pembeli). Keuangan dan BEP **tetap di POS** sampai versi Admin › Laporan siap dan dicoba; setelah itu baru dihapus dari POS. |
| **6. Sapu bersih** | Hapus kelas `skin-*` dan overlay lama dari POS, cek daftar §8 pedoman per halaman, uji di hari pasar. |

---

## 7. Keputusan Denny (POS, 2026-12-25)

| # | Keputusan |
| --- | --- |
| POS-1 | **A**: laporan untung, margin, keuangan, BEP, utang bahan pindah ke Admin › Laporan; POS hanya omset, pcs, transaksi, pasar; HPP tidak tampil di Kasir. Halaman keuangan dan BEP tetap di POS sampai versi Admin siap. |
| POS-2 | **A**: Kasir · Penjualan · Pelanggan · Laporan; Riwayat Perubahan di tombol profil. |
| POS-3 | **A, tetap wajib**. Layar izin dibuat jelas dan ramah (§3.6). |
| POS-4 | **Setuju** daftar §4. |

Pilihan yang ditimbang:

### Pertanyaan POS-1 — Data pemilik di HP kasir

Kasir sekarang melihat HPP di setiap produk, dan Laporan berisi untung,
margin, utang bahan, modal produksi dan BEP.

- **A. Pindahkan laporan keuangan (untung, margin, keuangan mingguan, BEP,
  utang bahan) ke Admin › Laporan; POS hanya omset, pcs, transaksi dan
  pasar; HPP tidak tampil di Kasir** — layar kasir lebih sederhana, data
  pemilik di app pemilik. Kekurangan: Denny membuka Admin untuk melihat BEP,
  dan halaman BEP perlu dipindah.
- **B. Tetap di POS tapi di tab "Laporan Pemilik" yang terpisah** — Denny
  tetap bisa lihat dari HP kasir. Kekurangan: hanya disembunyikan dari
  tampilan; kasir yang paham tetap bisa membukanya.
- **C. Biarkan seperti sekarang.**

**Rekomendasi: A.** Catatan: menyembunyikan di tampilan bukan pengamanan
data; membatasi data per akun butuh sistem peran (di luar rencana ini).

### Pertanyaan POS-2 — Menu bawah

- **A. Kasir · Penjualan · Pelanggan · Laporan; Riwayat Perubahan pindah
  ke tombol profil** — daftar transaksi punya menu sendiri, nama menu tidak
  berubah-ubah. Kekurangan: kasir perlu membiasakan diri sebentar.
- **B. Tetap 4 menu sekarang, hanya nama Laporan dibuat tetap.**

**Rekomendasi: A.**

### Pertanyaan POS-3 — Izin notifikasi

- **A. Tetap wajib** (app terkunci sampai notifikasi diizinkan) — semua HP
  kasir pasti menerima notifikasi. Kekurangan: kasir yang tidak bisa
  mengaktifkan tidak bisa jualan sama sekali.
- **B. Diminta saat pertama buka, bisa dilewati, lalu ada pengingat kecil
  di header** — kasir tetap bisa jualan. Kekurangan: sebagian HP mungkin
  tidak menerima notifikasi.

**Rekomendasi: B**, kecuali notifikasi memang wajib untuk pekerjaan kasir.

### Pertanyaan POS-4 — Istilah yang tetap

Keep, Retur, Tukar Tambah, Struk, Seri Penuh, Omset, HPP dan BEP tetap
ditulis apa adanya (seperti HPP/CMT/WO di Admin). Yang diganti hanya daftar
di §4 (misalnya Gabungan → Stok Semua Lokasi, Pesanan → Keranjang, Sync →
Belum terkirim).

**Rekomendasi: setuju dengan daftar §4.** Coret yang tidak cocok.
