# Rencana UX Admin — susunan baru yang lebih sederhana

> Aturan yang sama untuk semua app: [pedoman bersama](ux-pedoman-bersama.md).

> Dibuat 2026-12-24 atas permintaan Denny: Admin terasa "seperti kabel kusut",
> tidak ramah pemula, dan banyak bagian yang UI/UX-nya tidak rapi.
> Status: **disetujui Denny 2026-12-24** (jawaban di §7). Belum ada kode
> aplikasi yang diubah. Pindah warna Admin ke Aurum dikerjakan sekalian
> per kelompok halaman (§6), tidak terpisah.
>
> Sumber: pembacaan kode `apps/admin/src` di branch `refactor` (router,
> menu, 25 folder fitur), `docs/reports/ux-audit-m4-admin.md`,
> `docs/reports/audit-report-m4-admin.md`, `docs/product/prd.md`,
> `docs/decisions/stack-rewrite-2026.md` §4, dan 7 Prinsip UX di `CLAUDE.md`.
> Belum dicek di browser dalam keadaan login. Data "siapa dan seberapa
> sering" diambil dari jawaban Denny (§2.3).

---

## 1. Ringkasan singkat

Admin sekarang punya **19 halaman, 11 menu, dan sekitar 100 modal** yang
dibuat sendiri-sendiri. Fiturnya lengkap, masalahnya ada di susunan:

1. **Menu tidak dikelompokkan per pekerjaan.** 11 menu sejajar (Home,
   Produksi, Stok, Transfer, Buku, Pelanggan, Restock, Analytics, Riwayat,
   Ngorder, Trafik). Di HP hanya 5 yang terlihat, 6 lainnya di "Lainnya".
2. **Banyak fitur penting tersembunyi** di tab atau link kecil: Pengiriman
   ada di dalam Transfer, Benarkan Stok Massal dan Pindahkan Stok Lokasi
   jadi link kecil 11px di Stok Opname, Notifikasi hanya lewat lonceng,
   tombol **Keluar hanya ada di halaman Home**.
3. **Fitur yang sama ada di dua-tiga tempat** (detail di §2.4): benarkan
   stok, tambah/hapus produk, HPP, calon customer, jadwal/blast Ngorder,
   laporan produksi.
4. **Istilah sulit dan campur Inggris**: HPP, CMT, WO, Expected, Approve,
   Planning, Kanban, Blast, Cycle Count, di-approach, GD/CD/TG. Tegalgubug
   ditulis tiga cara.
5. **Nama menu dan judul halaman beda**: menu "Restock" judulnya "Persiapan
   Pasar", "Analytics" jadi "Dasbor Bisnis", "Buku" jadi "Buku Potongan",
   "Stok" jadi "Stok Opname". Tiga halaman judulnya cuma "DEERA".
6. **Pola tampilan tidak seragam**: 13 halaman membuat header sendiri dengan
   8 gaya judul berbeda, 56 modal dibuat manual dengan 5 gaya latar, tombol
   utama punya 21 gaya class berbeda, filter tanggal ada yang chip dan ada
   yang dropdown.
7. **Tombol ikon tanpa tulisan** untuk aksi penting (Filter, Bagikan, Unduh,
   Tambah bahan, Gabung duplikat, Hapus transfer, menu peta).
8. **Pesan error teknis** tampil ke staff (48 tempat "Gagal …: " + pesan
   server mentah), termasuk banner untuk developer di Buku Potongan
   ("Jalankan SQL di Supabase SQL Editor"). CMT masih memakai
   `window.confirm()` bawaan browser.

Usulan intinya (detail di §3-§5):

- **5 kelompok menu per pekerjaan**: Beranda, Produk & Stok, Produksi,
  Penjualan, Laporan. Akun (Keluar, tema, notifikasi) pindah ke tombol profil.
- **Beranda baru "Hari ini"**: daftar hal yang menunggu tindakan (transfer
  menunggu disetujui, setoran jahit belum diterima, tagihan bahan jatuh
  tempo, stok beda buku, persiapan pasar besok) plus tombol cepat.
- **Satu pola komponen Aurum** untuk header, tab, filter, periode tanggal,
  modal, konfirmasi, status, halaman kosong dan pesan error.
- **Bahasa sehari-hari**, istilah HPP, CMT dan WO tetap dipakai apa adanya, plus daftar
  istilah.
- **Pengerjaan per kelompok menu, digabung dengan pindah ke Aurum**, mulai
  dari fondasi dan navigasi, lalu Produk & Stok (paling sering dipakai).

---

## 2. Peta Admin sekarang

### 2.1 Menu

| Menu (label) | Path | Judul di halaman | Di HP |
| --- | --- | --- | --- |
| Home | `/` | DEERA · N Produk | bar bawah |
| Produksi | `/produksi/*` | PRODUKSI + sub-menu | bar bawah |
| Stok | `/stok-opname` | Stok Opname | bar bawah |
| Transfer | `/transfer` | Transfer Stok / Pengiriman | bar bawah |
| Restock | `/pasar-restock` | Persiapan Pasar | bar bawah |
| Buku | `/buku-potongan` | Buku Potongan | Lainnya |
| Pelanggan | `/pelanggan` | DEERA · Pelanggan | Lainnya |
| Analytics | `/analytics` | Dasbor Bisnis | Lainnya |
| Riwayat | `/history` | DEERA · Riwayat & Audit | Lainnya |
| Ngorder | `/ngorder` | Ngorder | Lainnya |
| Trafik | `/trafik` | Trafik Katalog | Lainnya |

Sub-menu Produksi: Planning (`/produksi/sampel`), Produksi
(`/produksi/record`), Jahit, HPP, Bahan, CMT.

Tidak ada di menu: `/notifikasi` (lonceng saja; di HP hanya dari header
Home), `/stok-opname/benarkan-stok` (link kecil), `/calon-customer` (halaman
yatim, isinya sama dengan tab "Calon" di Pelanggan).

### 2.2 Isi tiap halaman

| Halaman | Isi utama | Modal/sheet | Catatan |
| --- | --- | --- | --- |
| Home (`produk`) | Daftar produk, cari, filter, lencana istimewa, bagikan/unduh banyak, kirim WA per produk | ±10 (detail produk 869 baris, form produk 499 baris, filter, bagikan, unduh, cetak label, simpan gambar, benarkan stok, hapus, keluar) | Satu-satunya tombol Keluar. Tidak bisa tambah produk di sini. |
| Stok Opname | Pilih lokasi, progres hitung, daftar produk dengan status cocok/beda buku | 6 (hitung per produk, hitung semua lokasi, pindah stok lokasi, riwayat selisih, konfirmasi) | 3 aksi penting jadi link kecil: Benarkan Stok Massal, Pindahkan Stok Lokasi, Jadwal Cycle Count. |
| Benarkan Stok Massal | Daftar ukuran yang perlu dibenarkan, pilih sumber stok, simpan | 1 | Masih `.jsx`. Logika sama dengan tombol "Benarkan Stok ke N" di detail produk. |
| Transfer | Tab Transfer Stok (Menunggu/Disetujui/Ditolak) dan Pengiriman (surat jalan ekspedisi) | ±8 | Pengiriman tersembunyi di tab kedua. Campur "Approve" dan "Disetujui". |
| Buku Potongan | Tabel per produk: target produksi vs stok+terjual+dikirim, simpan perubahan | 0 | Istilah "Expected". Banner error untuk developer. |
| Pelanggan | Tab Pelanggan dan Calon | 2 | Kata "Customer" dan "Pelanggan" campur. |
| Persiapan Pasar | Cek stok H-1 per pasar, buat transfer | 1 | Menu bernama "Restock". |
| Analytics | 10 bagian lewat pemilih: Ringkasan Bisnis, Penjualan, Tren, Produk, Persediaan, Pasar, Pelanggan, Prediksi, Analisis Lanjutan, Produksi | - | Istilah KPI, ABC, Pareto, sell-through, Leaderboard. |
| Riwayat | Log perubahan dengan filter dropdown | 1 | Filter tanggal pakai dropdown, beda dari halaman lain. |
| Ngorder | Tab Peta, Jadwal, Blast | ≥12 | Menu hamburger di peta mengulang tab Jadwal dan Blast. "Ngorder" juga nama lokasi stok. |
| Trafik | Statistik pengunjung Catalog | 0 | Gaya header beda. |
| Notifikasi | Daftar notifikasi, tandai dibaca | 0 | Tidak ada tombol kembali. |
| Produksi › Planning | Alur Rencana → Sampel → Work Order → Selesai, plus Ditahan/Ditolak | ±10 (form WO 1011 baris) | Sub-menu "Planning", tahap "Rencana", path "sampel". 15 tombol aksi di kartu. |
| Produksi › Produksi | Catatan batch, tambah produk baru + batch | 2 (form batch 829 baris) | Label "Produksi" di dalam header "PRODUKSI". |
| Produksi › Jahit | Papan jahit tim sendiri, scan kartu, terima setoran | 5 | "Kanban", "Setoran" juga dipakai di CMT. |
| Produksi › HPP | Tab Template HPP, Kalkulator, Harga Dasar | 7 (form HPP 1060 baris) | HPP tidak pernah dijelaskan. |
| Produksi › Bahan | Tab Pembelian, Pinjam, Stok Bahan, tagihan per bulan | 4 | Tombol Tambah di badan halaman (ikon saja), beda dari halaman Produksi lain. |
| Produksi › CMT | Tab CMT Jahit dan CMT Full, kasbon vendor, invoice | ±9 | Masih `window.confirm()`. CMT tidak dijelaskan. |
| Login | Username, Password, Masuk | - | Label Inggris. |

### 2.3 Siapa yang memakai

Jawaban Denny (2026-12-24): **semua orang sering memakai Admin**, dan
halaman yang paling sering dibuka adalah **Home, Produksi, Transfer dan
Stok**. Admin juga belum punya sistem peran: semua akun melihat semua menu
(`prd.md` §2.1). Jadi susunan menu dibuat sama untuk semua orang, dan empat
halaman itu harus paling mudah dicapai (§3.1). Dari isi fiturnya, pekerjaan
per orang kira-kira:

| Peran | Pekerjaan di Admin |
| --- | --- |
| Pemilik (Denny) | Semua, terutama laporan, persetujuan transfer, HPP, keputusan produksi |
| Staff gudang/stok | Hitung stok, transfer dan persetujuan, pengiriman ekspedisi, persiapan pasar, cetak label |
| Staff produksi | Rencana dan sampel, catatan batch, jahit, bahan, vendor CMT |
| Tim lapangan (sales) | Ngorder (peta, jadwal kunjungan, WA massal), pelanggan dan calon pelanggan |
| Tim kreatif | Foto produk, bagikan/unduh foto, kirim WA produk |

### 2.4 Fitur dobel atau mirip

| Pekerjaan | Ada di | Usulan |
| --- | --- | --- |
| Benarkan stok | Detail produk ("Benarkan Stok ke N") dan halaman Benarkan Stok Massal | Satu alur "Cocokkan Stok". Tombol di detail produk membuka alur yang sama, sudah tersaring ke produk itu. |
| Stok vs produksi | Buku Potongan, tanda "beda buku" di Stok Opname, bagian "Stok Sesuai Produksi" di detail produk | Buku Potongan dan Benarkan Stok Massal digabung jadi halaman "Cocokkan Stok". Detail produk cukup menampilkan angka + tombol ke sana. |
| Tambah/hapus produk | Tambah hanya di Produksi › Produksi; edit dan hapus di Home; hapus juga di Produksi | Lihat keputusan 5 di §7. |
| HPP | Halaman HPP dan bagian HPP di form produk | Form produk hanya menampilkan HPP (baca saja) + tautan "Ubah di halaman HPP". |
| Pindah stok | Transfer, Persiapan Pasar ("Buat Transfer"), "Salin & Balik", dan "Pindahkan Stok Lokasi" (memindah SELURUH stok satu lokasi, tidak bisa dibatalkan) | Transfer tetap satu tempat. Persiapan Pasar tetap boleh membuat transfer (itu tujuannya). "Pindahkan Seluruh Stok Lokasi" dipindah ke halaman Alat & Pengaturan dengan konfirmasi ketik nama lokasi. |
| Calon pelanggan | Tab Calon di Pelanggan, halaman `/calon-customer`, form tambah calon di WA massal | Hapus halaman `/calon-customer` (alihkan ke tab Calon). |
| Jadwal dan WA massal Ngorder | Tab di Ngorder dan menu hamburger di peta | Hapus menu hamburger, cukup tab. |
| Laporan produksi | Analytics › Produksi (batch, bahan, tagihan jatuh tempo) dan halaman Produksi/Bahan | Laporan hanya angka ringkas dengan tautan ke halaman kerja. Aksi (tandai lunas) tetap di Bahan. |
| Persediaan menipis/tidak bergerak | Analytics › Persediaan dan Persiapan Pasar | Sama: laporan untuk melihat, Persiapan Pasar untuk bertindak. |
| Setoran | Jahit (terima kartu) dan CMT ("Setor") | Istilah dibedakan: "Terima Jahitan" (tim sendiri) dan "Terima dari CMT". |

### 2.5 Pola tampilan yang tidak seragam (angka dari kode)

- Header: 6 halaman Produksi lewat `ProduksiLayout`, 13 halaman lain membuat
  header sendiri. 8 gaya `h1` berbeda.
- Modal: 56 overlay dibuat manual (`fixed inset-0 z-50`), 5 variasi latar.
  `BottomSheet` bersama hanya dipakai 3 file. Ada 4+ pembungkus modal lokal
  (`produksi-bahan/Modal.tsx`, `FormModal`/`DeleteModal` di Planning,
  `BatchModal` di Produksi, modal inline di Home dan HPP).
- Judul modal: 5+ gaya. Tombol utama: 26 pemakaian dengan 21 class berbeda.
  Jarak huruf (tracking) 8 nilai berbeda.
- Sudut: sebagian besar kotak, tapi ada `rounded-full` ×60, `rounded-2xl`
  (stepper Planning), `rounded-sm`, `rounded-xl`.
- Warna lencana transfer: kuning di bar bawah, biru di "Lainnya". Lencana
  merah "produksi" sudah disiapkan tapi tidak pernah terisi.
- Ikon: emoji (🖼 ▦ ✎ 📷 📒 🗑) campur ikon SVG.

---

## 3. Susunan menu baru

### 3.1 Lima kelompok per pekerjaan

| Kelompok | Isi (nama baru) | Dari halaman lama |
| --- | --- | --- |
| **Beranda** | Hari ini | baru (§3.2) |
| **Produk & Stok** | Produk · Hitung Stok · Cocokkan Stok · Transfer Stok · Kirim ke Ekspedisi · Persiapan Pasar | Home, Stok Opname, Buku Potongan + Benarkan Stok Massal, Transfer, Pengiriman, Restock |
| **Produksi** | Rencana & Sampel · Batch Produksi · Jahit Tim Sendiri · CMT · Bahan · HPP | Planning, Produksi, Jahit, CMT, Bahan, HPP |
| **Penjualan** | Pelanggan · Ngorder (Peta, Jadwal) · WA Massal | Pelanggan + Calon, Ngorder, Blast |
| **Laporan** | Dasbor · Pengunjung Katalog · Riwayat Perubahan | Analytics, Trafik, Riwayat |

Di luar menu utama, di tombol profil (pojok kanan atas): nama akun, Notifikasi,
Mode gelap/terang, **Alat & Pengaturan** (Pindahkan Seluruh Stok Lokasi,
jadwal hitung stok, harga dasar HPP), Keluar.

Empat halaman yang paling sering dibuka (Home, Produksi, Transfer, Stok)
tetap satu-dua ketukan: Beranda di bar bawah, Produksi di bar bawah,
Transfer Stok dan Hitung Stok paling atas di hub Produk & Stok dan juga
jadi tombol cepat di Beranda.

Kenapa per pekerjaan: staff baru biasanya tahu "saya mau mengurus stok" atau
"saya mau mengurus produksi", bukan nama fitur seperti "Buku" atau "Trafik".
Lima kelompok juga pas dengan lima tombol bar bawah di HP, jadi tidak ada
lagi menu tersembunyi di "Lainnya".

### 3.2 Beranda "Hari ini"

Halaman awal sekarang adalah daftar produk. Usulan: halaman awal menjawab
"apa yang perlu saya kerjakan hari ini?".

- **Perlu tindakan** (kartu yang bisa diketuk, hanya muncul kalau ada isinya):
  transfer menunggu disetujui, setoran jahit belum diterima, tagihan bahan
  jatuh tempo minggu ini, produk beda buku, hitung stok terjadwal hari ini,
  persiapan pasar besok (pakai `marketDay`), sampel menunggu ditinjau.
- **Tombol cepat**: Cari produk, Hitung stok, Buat transfer, Terima jahitan.
- **Ringkas**: penjualan kemarin dan stok total per lokasi (angka saja,
  tautan ke Dasbor).
- Notifikasi terbaru (3 teratas).

Daftar produk pindah ke Produk & Stok › Produk, tetap satu ketukan dari bar
bawah.

### 3.3 Halaman kelompok (hub)

Mengetuk kelompok di bar bawah membuka halaman berisi daftar sub-halaman,
masing-masing dengan **satu kalimat penjelasan** dan angka yang menunggu.
Contoh Produk & Stok (angka di kurung diisi otomatis):

- Produk — "Lihat, ubah, dan bagikan produk." (jumlah produk)
- Hitung Stok — "Hitung stok fisik per lokasi." (jumlah belum dihitung)
- Cocokkan Stok — "Samakan stok dengan catatan produksi." (jumlah ukuran perlu dicek)
- Transfer Stok — "Pindahkan barang antar lokasi dengan persetujuan." (jumlah menunggu)
- Kirim ke Ekspedisi — "Surat jalan untuk paket ke ekspedisi."
- Persiapan Pasar — "Cek barang yang perlu dibawa besok."

Di komputer, sidebar menampilkan kelompok dengan sub-halaman di bawahnya
(bisa dilipat), jadi hub tidak perlu dibuka.

### 3.4 Path (alamat halaman)

Path lama tetap jalan lewat redirect supaya bookmark, notifikasi dan link
di pesan WA tidak putus. Usulan path baru per kelompok:
`/`, `/stok/produk`, `/stok/hitung`, `/stok/cocokkan`, `/stok/transfer`,
`/stok/ekspedisi`, `/stok/pasar`, `/produksi/rencana`, `/produksi/batch`,
`/produksi/jahit`, `/produksi/vendor`, `/produksi/bahan`, `/produksi/hpp`,
`/penjualan/pelanggan`, `/penjualan/ngorder`, `/penjualan/wa-massal`,
`/laporan/dasbor`, `/laporan/katalog`, `/laporan/riwayat`, `/notifikasi`,
`/pengaturan`. Path kelompok (`/stok`, `/produksi`, `/penjualan`, `/laporan`)
membuka halaman kelompok (hub), jadi Dasbor pindah ke `/laporan/dasbor`.
Kirim ke Ekspedisi sudah punya halaman sendiri di `/stok/ekspedisi`; link lama
`/stok/transfer?tab=pengiriman` diarahkan ke sana. WA Massal juga punya halaman
sendiri di `/penjualan/wa-massal`; link lama `/penjualan/ngorder?tab=blast` diarahkan ke sana.

---

## 4. Bahasa yang mudah untuk staff baru

### 4.1 Aturan

1. Label tombol = kata kerja + benda: "Simpan Produk", "Setujui Transfer",
   bukan "OK" atau ikon saja.
2. Pakai bahasa sehari-hari, tanpa singkatan di dalam kurung. **HPP, CMT
   dan WO tetap ditulis apa adanya** karena sudah dipakai semua orang
   (keputusan Denny).
   Istilah lain yang bisa membingungkan diberi tombol "?" kecil berisi
   penjelasan satu kalimat.
3. Tidak campur Inggris kalau ada kata Indonesia yang biasa dipakai.
4. Nama lokasi selalu lengkap: Gudang, Cideng, Tegalgubug, Ngorder. Kalau
   tempat sempit (tabel), singkatan diberi keterangan di atas tabel.
5. Nama menu = judul halaman. Tidak ada judul "DEERA" di halaman isi.
6. Pesan error: apa yang gagal + apa yang bisa dilakukan. Contoh: "Gagal
   menyimpan transfer. Periksa internet lalu coba lagi." Detail teknis
   hanya ke `console.error`.
7. Aksi berbahaya (hapus, pindah seluruh stok) selalu dengan modal
   konfirmasi Aurum yang menyebut akibatnya, tidak pernah `window.confirm`.

### 4.2 Daftar istilah

| Sekarang | Usulan tampilan |
| --- | --- |
| Home | Beranda (Hari ini) / Produk |
| Stok Opname | Hitung Stok |
| Buku Potongan, Expected | Cocokkan Stok, Target Produksi |
| Benarkan Stok Massal | Cocokkan Stok › Benarkan |
| Restock | Persiapan Pasar |
| Pengiriman | Kirim ke Ekspedisi |
| Approve / approval | Setujui / persetujuan |
| Planning | Rencana |
| Work Order (WO) | WO (tetap) |
| Repeat | Produksi Ulang |
| Produksi (sub-menu) / Catatan Produksi | Batch Produksi |
| Kanban Jahit | Papan Jahit |
| Scan & Terima Setoran | Scan Kartu & Terima Jahitan |
| CMT | CMT (tetap) |
| CMT Full | CMT Full (tetap) |
| HPP | HPP (tetap) |
| gelaran | satu gelaran kain (dijelaskan di "?") |
| Blast / Blast WA | WA Massal |
| Calon Customer | Calon Pelanggan |
| di-approach | sudah didatangi |
| Cycle Count | Jadwal Hitung Stok |
| GD / CD / TG | Gudang / Cideng / Tegalgubug |
| Analytics, KPI, Leaderboard, sell-through | Dasbor, angka utama, peringkat, kecepatan laku |
| Trafik | Pengunjung Katalog |
| Riwayat & Audit | Riwayat Perubahan |
| Username | Nama pengguna |

---

## 5. Pola komponen Aurum yang seragam

Komponen Aurum yang sudah ada di `packages/shared/components/aurum/`:
Button, Input, Badge, Card, Modal, Stepper. Untuk Admin perlu ditambah
beberapa pola supaya tiap halaman tidak membuat sendiri lagi:

| Pola | Aturan pakai | Menggantikan |
| --- | --- | --- |
| **AppShell** | Satu layout untuk semua halaman: sidebar (komputer) / bar bawah 5 kelompok (HP), tombol profil, tombol kembali di sub-halaman | `ProduksiLayout` + 13 header buatan sendiri |
| **PageHeader** | Judul = nama menu, satu kalimat penjelasan opsional, **maksimal satu tombol utama** di kanan, aksi lain di menu "⋯" | 8 gaya `h1` |
| **Tabs** | Satu gaya tab, maksimal 4 tab, label pendek | tab di Transfer, Pelanggan, HPP, Bahan, CMT, Ngorder, Blast |
| **FilterBar** | Kotak cari + tombol "Filter" bertulisan + chip filter aktif + "Hapus filter" | filter ikon saja dan "Hapus"/"Hapus Filter" |
| **PeriodPicker** | Hari ini · 7 hari · Bulan ini · Pilih tanggal | chip dan dropdown yang berbeda-beda |
| **Modal (form)** | Aurum Modal, penuh layar di HP, judul, isi bisa digulir, tombol di bawah: Batal (kiri) + aksi utama (kanan, dengan loading) | 56 overlay manual + 4 pembungkus lokal |
| **ConfirmDialog** | Judul pertanyaan, akibatnya, tombol merah untuk hapus | modal hapus per fitur + `window.confirm` |
| **Sheet pilihan** | `BottomSheet` untuk memilih (lokasi, urutan, aksi lain) | dropdown dan menu custom |
| **StatusBadge** | Peta tetap: Menunggu = kuning, Disetujui/Selesai/Lunas = hijau, Ditolak/Batal = merah, Draf = abu | warna status per fitur |
| **EmptyState / ErrorState** | Kalimat + satu tombol tindakan; error ramah (§4.1 no. 6) | teks kosong dan error mentah per halaman |
| **ListCard** | Kartu daftar: judul, info kecil, status, aksi utama 1-2, sisanya di "⋯" | kartu dengan 8-15 tombol (Planning, CMT) |
| **StatCard** | Angka besar + label, untuk Beranda, Dasbor, detail produk | StatCard per fitur |

Aturan visual (ikut Aurum, `stack-rewrite-2026.md` §4): tema terang default
untuk Admin, font Fraunces (judul) + Manrope (isi), aksen indigo, sudut dan
jarak sesuai token Aurum. Warna lama dilebur ke token Aurum terdekat seperti
Catalog dan Finance (pilihan Denny), tanpa menambah token baru. Dokumen
cetak (surat jalan, label, struk, kartu share PNG) tetap memakai warna
tetapnya.

Ikon: satu set ikon SVG, tidak memakai emoji di tombol. Tombol ikon-saja
hanya untuk yang semua orang paham (tutup, kembali, cari di dalam kotak
cari). Semua yang lain ikon + tulisan.

Kartu Planning yang punya sampai 15 tombol: tampilkan **satu tombol
"langkah berikutnya"** sesuai tahap (misalnya "Tandai Sampel Jadi"), sisanya
di menu "⋯". Pola yang sama untuk kartu CMT dan Transfer.

---

## 6. Urutan pengerjaan

Prinsip: tiap kelompok dikerjakan **sekali jalan**: rapikan susunan, ganti
istilah, pakai pola komponen, dan pindah ke warna Aurum. Satu PR kecil per
halaman atau per 2-3 halaman kecil, ke branch `refactor`. Tiap PR dicek
terhadap 7 Prinsip UX dan test diperbarui.

| Tahap | Isi | Kenapa urutan ini |
| --- | --- | --- |
| **0. Fondasi** | Token Aurum ditambahkan ke Tailwind Admin **berdampingan** dengan `skin-*` (halaman lama tidak berubah), font Aurum, pola komponen §5 dibuat + test, helper pesan error ramah, daftar istilah sebagai konstanta | Semua tahap berikutnya memakai ini. Belum mengubah tampilan halaman mana pun. |
| **1. Navigasi + Beranda** | AppShell, 5 kelompok, hub kelompok, tombol profil (Keluar, tema, notifikasi), Beranda "Hari ini", redirect path lama, hapus `/calon-customer` dan menu hamburger peta | Paling terasa bagi staff, dan halaman lama sudah bisa hidup di dalam shell baru walau warnanya belum Aurum. |
| **2. Produk & Stok** | Produk (daftar, detail, form), Hitung Stok, Cocokkan Stok (gabungan Buku Potongan + Benarkan Massal), Transfer Stok, Kirim ke Ekspedisi, Persiapan Pasar | Dipakai paling sering setiap hari, dan paling banyak fitur dobel. |
| **3. Produksi** | Rencana & Sampel (tombol langkah berikutnya), Batch Produksi, Jahit, CMT (hapus `window.confirm`), Bahan, HPP | Form terbesar (WO 1011 baris, HPP 1060 baris, Batch 829 baris), perlu dipecah jadi langkah. |
| **4. Penjualan** | Pelanggan + Calon, Ngorder (Peta, Jadwal), WA Massal | Dipakai tim lapangan, di HP. |
| **5. Laporan** | Dasbor (10 bagian jadi 3-4 kelompok, istilah ramah), Pengunjung Katalog, Riwayat Perubahan, Notifikasi | Hanya baca, risiko paling kecil. |
| **6. Sapu bersih** | Hapus kelas `skin-*` dan `ProduksiLayout` dari Admin, hapus komponen modal lama, cek 7 Prinsip UX per halaman dicatat di `ux-audit-m4-admin.md` | Penutup M4. |

Catatan koordinasi:

- Sesi refactor memegang `apps/admin` dan `packages/shared`. Pola komponen
  di tahap 0 sebaiknya masuk `packages/shared/components/aurum/` supaya
  Finance dan POS bisa memakai yang sama.
- Fitur yang masih berubah di `master` (stok, benarkan stok, kolase) ikut
  sinkron master mingguan sebelum halamannya dikerjakan, supaya tidak
  menimpa perbaikan yang baru masuk.
- Tahap 1 bisa dites Denny di komputer (`npm run dev:admin`) sebelum
  tahap 2 dimulai.

---

## 7. Keputusan Denny (2026-12-24)

| # | Topik | Keputusan |
| --- | --- | --- |
| 1 | Siapa yang memakai | Semua orang sering memakai Admin. Halaman paling sering: Home, Produksi, Transfer, Stok. |
| 2 | Susunan menu | 5 kelompok per pekerjaan (§3.1). |
| 3 | Halaman awal | Beranda "Hari ini" (§3.2). |
| 4 | Istilah | Bahasa sehari-hari tanpa singkatan dalam kurung. HPP, CMT dan WO tetap dipakai apa adanya (§4). |
| 5 | Tambah dan hapus produk | Tombol "+ Produk Baru" di halaman Produk membuka form batch yang sama; hapus hanya dari detail produk. |
| 6 | Pindahkan Seluruh Stok Lokasi | Diserahkan ke kami. Dipilih: pindah ke Alat & Pengaturan, dengan konfirmasi mengetik nama lokasi asal, ringkasan jumlah pcs yang akan pindah, dan catatan di Riwayat. Alasan: aman dari salah ketuk tanpa perlu sistem peran. |
| 7 | Kapan pindah ke Aurum | Sekalian saat tiap kelompok halaman dirapikan (§6). |

### Langkah pertama yang diusulkan

1. **Tahap 0 (fondasi), satu PR:** token Aurum ditambahkan di Tailwind
   Admin berdampingan dengan `skin-*`, font Aurum, pola komponen §5
   (AppShell, PageHeader, Tabs, FilterBar, PeriodPicker, ConfirmDialog,
   StatusBadge, EmptyState/ErrorState) beserta test, helper pesan error
   ramah, dan daftar istilah sebagai konstanta. Tampilan halaman yang ada
   belum berubah.
2. **Tahap 1 (navigasi + Beranda), 2-3 PR:** AppShell dengan 5 kelompok dan
   hub, tombol profil (Keluar, tema, notifikasi, Alat & Pengaturan),
   redirect path lama, Beranda "Hari ini". Denny mencoba di komputer
   sebelum lanjut.
3. **Tahap 2 (Produk & Stok):** mulai dari halaman yang paling sering
   dibuka, yaitu Produk, Hitung Stok dan Transfer Stok, lalu Cocokkan Stok,
   Kirim ke Ekspedisi, Persiapan Pasar.

---

## 8. Yang tidak termasuk rencana ini

- Mengubah logika bisnis (rumus stok, HPP, gajian) atau database. Semua
  perubahan di atas hanya tampilan, susunan dan teks, kecuali Beranda yang
  membaca data yang sudah ada.
- Sistem peran/akses per staff (menu atau akses berbeda per orang).
- POS, Finance, Catalog, Studio. Pola komponen dari tahap 0 boleh dipakai
  mereka nanti.
