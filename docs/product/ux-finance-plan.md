# Rencana UX Finance — gajian dan kas yang lebih rapi

> Dibuat 2026-12-24 atas permintaan Denny: cek "kabel kusut" di semua app.
> Status: **disetujui Denny 2026-12-25** (jawaban di §7). Belum ada kode yang diubah.
> Ikut [pedoman bersama](ux-pedoman-bersama.md). Belum ada kode yang diubah.
>
> Sumber: kode `apps/finance/src` di branch `refactor` (semua sudah warna
> Aurum; Button/Modal Aurum sudah dipakai di Kasbon dan daftar Gajian),
> `docs/reports/audit-report-m5-finance.md`. Rumus gaji tidak diubah.

---

## 1. Ringkasan

Finance sudah paling maju (semua warna Aurum, tanpa `window.confirm`),
tapi susunannya masih kusut:

1. **Tidak ada tombol Keluar sama sekali**, padahal pesan error menyuruh
   "Keluar lalu masuk lagi".
2. **6 menu di bar bawah dengan tulisan 8 px**, "Petty" terpotong,
   "Setelan" tapi judulnya "Pengaturan", "Dashboard" berbahasa Inggris.
   Judul halaman di HP tidak tampil (yang tampil subjudul).
3. **Halaman gajian punya 8 tab** (Potong, Jahit, Finishing, QC, Kreatif,
   CMT, Tambahan, Ringkasan). Sulit dilihat di HP dan tidak ada tanda tim
   mana yang sudah diisi.
4. **Cara menyimpan beda**: tab tim tersimpan langsung, tab Tambahan harus
   tekan "Simpan sebagai Draft".
5. **Gajian diam-diam mengubah stok Gudang**: setelah Finishing disimpan,
   jendela "Rekonsiliasi Stok" muncul sendiri dan menulis stok.
6. **Satu hal, tiga nama**: total yang dibayar = "Request" (daftar) =
   "Total Mingguan" (ringkasan); petty cash = "Pettycash" = "Petty Cash" =
   "Uang Denny & Wulan Terpakai".
7. **CMT dicatat dua kali**: di Admin (kirim, setor, invoice, tandai
   dibayar) dan di gajian Finance (nama vendor diketik bebas).
8. **"Kasbon" berarti dua hal**: kasbon karyawan (Finance) dan kasbon
   vendor (Admin).
9. **QC tidak muncul di rincian kartu gajian** (datanya bernama `total_qa`).
10. **Pola masih campur**: 3 jenis modal (Aurum, modal gajian sendiri,
    buatan sendiri), tombol tambah 4 bentuk ("+ Tambah", "+ Input
    Finishing", "+ Catat", tombol header), hapus baris 3 bentuk ("×", "−
    Hapus", "Hapus"), 11 input tanggal bawaan browser, emoji di sebagian
    tombol.
11. **Filter Petty Cash membingungkan**: memilih "Semua" diam-diam mematikan
    filter bulan; penjelasannya hanya tooltip yang tidak muncul di HP.

---

## 2. Peta Finance sekarang

| Menu | Path | Isi | Modal |
| --- | --- | --- | --- |
| Dashboard | `/` | Petty cash bulan ini, kasbon aktif, 5 gajian terakhir, aksi cepat | 0 |
| Gajian | `/gajian`, `/gajian/:id` | Daftar periode (Sabtu), detail 8 tab, finalisasi, bagikan | 9 (periode baru, 6 form tim, rekonsiliasi stok, bagikan) + scan kartu |
| Kasbon | `/kasbon` | Total sisa, filter lunas, kartu per karyawan, cicilan, riwayat | 3 |
| Petty | `/pettycash` | Saldo, bulan, filter isi/keluar, catat, bagikan | 2 |
| Karyawan | `/karyawan` | Filter tim, aktif/nonaktif, tambah/edit | 1 |
| Setelan | `/pengaturan` | 16 tarif upah | 0 |

Alur gajian: "+ Periode Baru" (pilih Sabtu) → tiap tim: tab → "+ Tambah" →
form → simpan → Finishing: rekonsiliasi stok muncul sendiri → Tambahan
(petty cash, gas, ATK, lain-lain, potongan kasbon) → "Simpan sebagai Draft"
→ Ringkasan → "Finalisasi Gajian" → "Bagikan Ringkasan". Tidak ada langkah
"sudah dibayar" ("final" berarti dikunci).

Dobel atau mirip: kartu "Riwayat Gajian" di Dashboard = kartu daftar Gajian;
angka petty cash di Dashboard = di halaman Petty Cash; scan kartu jahit di
Admin dan lagi di gajian Jahit.

---

## 3. Susunan baru

### 3.1 Menu bawah (5)

**Beranda · Gajian · Kasbon · Petty Cash · Karyawan.** Pengaturan tarif
pindah ke tombol profil (nama akun, Mode gelap/terang, Pengaturan Tarif,
**Keluar**). Tulisan menu ukuran normal, tidak dipotong.

### 3.2 Beranda

- **Perlu tindakan**: gajian minggu ini belum dibuat / belum difinalisasi,
  tim yang belum diisi, saldo petty cash menipis.
- Ringkas: saldo petty cash, total sisa kasbon, total gaji minggu lalu.
- Tombol cepat: "+ Gajian Minggu Ini" (langsung membuat periode), "+ Catat
  Petty Cash", "+ Kasbon Baru".

### 3.3 Halaman satu periode gajian

Ganti 8 tab dengan **daftar langkah** (keputusan F1):

```
Gajian Sabtu, 27 Des 2026                    [Draf]
1. Isi per tim
   ✓ Potong      4 orang   Rp 1.240.000   ›
   ✓ Jahit       9 orang   Rp 3.180.000   ›
   ○ Finishing   belum diisi              ›
   ○ QC          belum diisi              ›
   ✓ Kreatif     2 orang   Rp   410.000   ›
   ○ CMT         belum diisi              ›
2. Tambahan & potongan kasbon             ›
3. Ringkasan & finalisasi                 ›
```

- Ketuk tim → halaman tim dengan daftar orang dan tombol "+ Tambah Orang".
- Tiap baris tim punya tombol **+** yang langsung membuka form orang di atas
  daftar langkah (tanpa masuk halaman tim). Form baru punya tombol
  **Simpan & tambah lagi** untuk orang berikutnya. Karyawan tim dipilih lewat
  chip sekali ketuk (dropdown kalau tim lebih dari 12 orang).
- Tombol "Buat Gajian Minggu Ini" di Beranda langsung membuat periode Sabtu
  ini dan membukanya. Gajian 6 tim: ±36 ketukan → ±19 (hitungan dari kode).
- Semua isian tersimpan langsung (termasuk Tambahan), dengan tanda
  "Tersimpan" kecil. Tidak ada tombol "Simpan sebagai Draft".
- Di komputer, ringkasan tetap terlihat di samping.
- Form Jahit (466 baris) dan Finishing (392 baris) dipecah per bagian
  (kartu jahit, permak, tambahan manual).

### 3.4 Finishing dan stok

Rekonsiliasi stok tidak lagi muncul sendiri. Di halaman tim Finishing ada
tombol jelas **"Masukkan hasil Finishing ke Stok Gudang"** dengan ringkasan
("12 produk, 340 pcs akan ditambahkan ke Gudang"), konfirmasi, dan catatan
di Riwayat Perubahan (keputusan F3).

### 3.5 Kasbon, Petty Cash, Karyawan

- Kasbon: judul "Kasbon Karyawan". Kartu menampilkan potongan yang datang
  dari gajian ("dipotong di gajian 27 Des"). Riwayat tetap bisa dibuka.
- Petty Cash: `PeriodPicker` dan filter jenis terpisah dan saling bebas
  (memilih "Semua" tidak mengubah bulan).
- Karyawan: nonaktifkan minta konfirmasi.

---

## 4. Istilah Finance

| Sekarang | Usulan |
| --- | --- |
| Dashboard | Beranda |
| Petty, Pettycash, Uang Denny & Wulan Terpakai | Petty Cash (Denny: uangnya sama) |
| Request, Total Mingguan, `total_request` | Total Mingguan |
| Setelan, Tarif Upah | Pengaturan Tarif |
| Kasbon | Kasbon Karyawan |
| CMT Luar | CMT |
| draft / final (huruf kecil mentah) | Draf / Final (StatusBadge) |
| Finalisasi Gajian | Kunci Gajian |
| Rekonsiliasi Stok Finishing | Masukkan ke Stok Gudang |
| Jml Pola, Jml Sampel, Tgl Kirim | Jumlah Pola, Jumlah Sampel, Tanggal Kirim |
| Share, ↗ Share, 📤 Bagikan Ringkasan | Bagikan |
| Unduh PNG | Unduh Gambar |
| QC, QA | QC |
| HPP, CMT, kasbon, cicilan, permak, hangtag | tetap |

---

## 5. Pola komponen

Sama dengan pedoman bersama. Khusus Finance:

- Modal gajian sendiri (`gajian/components/Modal.tsx`, dipakai 7 form) dan
  `ConfirmDialog` Finance diganti `Modal` dan `ConfirmDialog` Aurum.
- Tab chip gajian diganti daftar langkah (§3.3) atau `Tabs`.
- 11 input tanggal → `PeriodPicker` (periode) atau `Input type="date"`
  Aurum (satu tanggal).
- Kartu bagikan PNG (`GajianShareCard`) tetap warna tetap (dokumen gambar).

---

## 6. Urutan pengerjaan

| Tahap | Isi |
| --- | --- |
| **1. Kerangka** | `AppShell` Finance, 5 menu, tombol profil dengan **Keluar**, `PageHeader` di semua halaman (judul tampil di HP). |
| **2. Gajian** | Halaman periode jadi daftar langkah, halaman per tim, semua form pakai `Modal` Aurum, Tambahan tersimpan langsung, tombol stok Finishing yang jelas, istilah §4. |
| **3. Kasbon, Petty Cash, Karyawan, Pengaturan** | Komponen bersama, `PeriodPicker`, filter Petty Cash diperbaiki, konfirmasi nonaktif karyawan. |
| **4. Beranda** | Perlu tindakan + tombol cepat. |
| **5. Keterhubungan** | Vendor CMT dari daftar Admin (F2), tombol stok Finishing (F3). |
| **6. Sapu bersih** | Hapus modal dan dialog lama, cek daftar §8 pedoman. |

---

## 7. Keputusan Denny (Finance, 2026-12-25)

| # | Keputusan |
| --- | --- |
| F1 | **A**: halaman periode jadi daftar 6 tim + Tambahan + Ringkasan. |
| F2 | **A sekarang** (vendor CMT dipilih dari daftar Admin), B nanti sebagai pekerjaan terpisah. |
| F3 | **A**: tombol jelas "Masukkan hasil Finishing ke Stok Gudang", tercatat di Riwayat. |
| F4 | **A**: "Petty Cash" di semua tempat; "Uang Denny & Wulan Terpakai" adalah uang yang sama. |

Pilihan yang ditimbang:

### Pertanyaan F1 — Halaman satu periode gajian

- **A. Daftar langkah: 6 tim sebagai kartu dengan tanda ✓/○ dan total,
  lalu Tambahan, lalu Ringkasan** — terlihat tim mana yang belum diisi,
  mudah di HP. Kekurangan: satu ketukan lebih untuk masuk ke tim.
- **B. Tetap 8 tab, hanya dirapikan** — tidak ada yang perlu dipelajari.
  Kekurangan: tetap padat dan tidak terlihat mana yang belum diisi.

**Rekomendasi: A.**

### Pertanyaan F2 — CMT dicatat dua kali

- **A. Sekarang: di gajian, vendor CMT dipilih dari daftar vendor Admin
  (tidak diketik bebas), upah tetap diisi di Finance** — nama vendor sama
  di dua app, perubahan kecil. Kekurangan: jumlah kirim/terima masih
  diketik dua kali.
- **B. Gajian CMT otomatis mengambil setoran CMT minggu itu dari Admin** —
  benar-benar tersambung, tidak ketik dua kali. Kekurangan: perlu ubah
  logika dan database, pekerjaan terpisah yang lebih besar.
- **C. Biarkan terpisah.**

**Rekomendasi: A sekarang, B nanti** sebagai pekerjaan sendiri.

### Pertanyaan F3 — Gajian Finishing mengubah stok Gudang

- **A. Tetap di Finance, tapi jadi tombol jelas "Masukkan hasil Finishing
  ke Stok Gudang" dengan ringkasan dan catatan di Riwayat** — tidak ada
  perubahan stok diam-diam. Kekurangan: staff harus ingat menekan tombol.
- **B. Pindahkan ke Admin (Hitung Stok)** — semua urusan stok di satu app.
  Kekurangan: alur gajian Finishing dan stok jadi terpisah app.
- **C. Biarkan muncul sendiri seperti sekarang.**

**Rekomendasi: A.**

### Pertanyaan F4 — Nama untuk uang petty cash di gajian

Di Tambahan dan Ringkasan gajian tertulis "Uang Denny & Wulan Terpakai",
di tempat lain "Petty Cash".

- **A. Pakai "Petty Cash" di semua tempat** — satu nama, sama dengan
  menunya. Kekurangan: kalau "Uang Denny & Wulan" memang berbeda dari petty
  cash, nama ini kurang tepat.
- **B. Tetap "Uang Denny & Wulan Terpakai"** — kalau memang uang pribadi
  yang berbeda.

**Rekomendasi: A**, kecuali itu memang uang yang berbeda dari petty cash.
