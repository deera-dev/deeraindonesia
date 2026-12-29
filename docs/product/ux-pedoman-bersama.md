# Pedoman UX bersama — semua app Deera

> Dibuat 2026-12-24 atas permintaan Denny: "semua kabel harus rapih dan
> tertata, tersusun dengan baik, enak dilihat, apalagi untuk orang OCD,
> semua harus connect", untuk **semua app**, bukan Admin saja.
> Status: **disetujui Denny 2026-12-25** (jawaban di §9). Belum ada kode yang diubah.
>
> Dokumen ini adalah aturan yang sama untuk Admin, POS, Finance, Studio dan
> Catalog. Rencana per app menyusul aturan ini:
> [Admin](ux-admin-plan.md) (sudah disetujui), [POS](ux-pos-plan.md),
> [Finance](ux-finance-plan.md), [Studio](ux-studio-plan.md),
> [Catalog](ux-catalog-plan.md).
>
> Dasar: 7 Prinsip UX di `CLAUDE.md`, Aurum di
> `docs/decisions/stack-rewrite-2026.md` §4, komponen bersama dari PR #224
> (`packages/shared/components/aurum/`), dan keputusan Denny di rencana Admin
> (bahasa sehari-hari, HPP/CMT/WO tetap).

---

## 1. Kondisi sekarang dalam angka

| App | Halaman | Modal buatan sendiri | Gaya tombol utama | Warna | Komponen Aurum bersama dipakai |
| --- | --- | --- | --- | --- | --- |
| Admin | 19 | 56 | 21 | lama (`skin-*`) | belum, fondasi baru masuk (#224) |
| POS | 4 + banyak modal | 20 | ±18 | Kasir sudah Aurum, sisanya lama | 0 |
| Finance | 7 | 6 (+1 dipakai 7 form) | 8 | Aurum | Button/Modal di 8 file |
| Studio | 9 | 1 | kit sendiri | tema gelap sendiri | 0 |
| Catalog | 3 + 5 modal | 7 | buatan sendiri | Aurum (warna saja) | 0 |

Masalah yang sama muncul di semua app:

1. **Tombol Keluar tidak seragam**: Admin hanya di Home, Finance tidak ada
   sama sekali, POS dan Studio di header.
2. **Pilihan periode tanggal** ada 4-5 bentuk berbeda (chip, dropdown,
   tombol, input bulan) dengan pilihan yang beda-beda ("Bulan Ini", "30
   Hari", "Tahun Ini", "Semua").
3. **Pesan error teknis** tampil ke pemakai di semua app (Admin 48 tempat,
   POS ±17, Studio 59, Catalog 2), termasuk pesan untuk developer
   ("jalankan migrasi ...", "Jalankan SQL di Supabase").
4. **Bahasa campur**: Dashboard, Share, Generate, Publish, Visit Us, Best
   Seller, Sync, History, Approve.
5. **Tulisan huruf kapital semua** dengan jarak huruf lebar di banyak
   tempat (Admin 681, POS 171, Finance 105 pemakaian `uppercase`), sulit
   dibaca di HP.
6. **Nama lokasi** ditulis lengkap, disingkat GD/CD/TG, atau dieja
   "TegalGubug"/"Tegal".
7. **Ikon**: emoji di tombol (📷 📤 🗑 ✎ ↗) campur ikon SVG buatan
   sendiri, Studio memakai set ikon lain (lucide).

---

## 2. Kerangka layar (sama di semua app)

Satu komponen `AppShell` untuk semua app internal (Admin, POS, Finance,
Studio). Catalog publik punya kerangka sendiri (§2.4).

### 2.1 HP

```
┌─────────────────────────────┐
│ [Judul halaman]   [aksi] [●]│  ← header: judul = nama menu, maks 1 tombol utama, tombol profil
├─────────────────────────────┤
│ [Tab]  [Tab]  [Tab]         │  ← kalau ada, maks 4-5 tab
│ [Cari........] [Filter]     │  ← FilterBar
│ [Hari ini][7 hari][...]     │  ← PeriodPicker kalau ada tanggal
│                             │
│  isi halaman                │
│                             │
├─────────────────────────────┤
│  ▢     ▢     ▢     ▢     ▢  │  ← bar bawah: maks 5, ikon + tulisan
└─────────────────────────────┘
```

### 2.2 Komputer

Sidebar kiri (nama app, menu berkelompok, profil di bawah), isi di kanan.
Menu dan urutannya sama persis dengan bar bawah HP.

### 2.3 Tombol profil (pojok kanan atas, semua app)

Isi selalu sama dan urutannya sama: nama akun · Notifikasi (kalau app punya)
· Mode gelap/terang · Pengaturan app · **Keluar** (paling bawah, minta
konfirmasi). Tidak ada tombol Keluar di tempat lain.

### 2.4 Catalog (publik)

Tidak memakai sidebar atau bar bawah. Tetap memakai komponen Aurum yang
sama (Button, Modal, Input, Badge), font dan aturan bahasa yang sama.

---

## 3. Aturan tata letak (detail, supaya rapi)

| Hal | Aturan |
| --- | --- |
| Judul halaman | Sama dengan nama menu. Tidak ada judul "DEERA"/"FINANCE" di halaman isi. |
| Tombol utama halaman | Maksimal satu, selalu di kanan header. Contoh: "+ Transfer Baru", "+ Kasbon Baru". |
| Aksi lain | Di menu "⋯" di header atau di kartu. |
| Tombol di bawah modal | **Batal di kiri, aksi utama di kanan.** Aksi hapus berwarna merah. |
| Urutan aksi di kartu | Aksi paling sering paling kiri, hapus selalu paling kanan atau di "⋯". |
| Kartu daftar | Judul · info kecil · status di kanan atas · maksimal 2 tombol, sisanya "⋯". |
| Jarak | Pakai skala token Aurum (4, 8, 12, 16, 24, 32 px). Jarak antar kartu 12, jarak isi halaman ke tepi 16 (HP) / 32 (komputer). |
| Sudut | Mengikuti token Aurum. Tidak mencampur kotak, `rounded-full` dan `rounded-2xl` dalam satu layar. Chip boleh bulat. |
| Huruf kapital | Huruf kapital semua **hanya** untuk label kecil (misalnya nama kelompok di sidebar). Judul, tombol dan isi memakai huruf biasa ("Simpan Produk"). |
| Font | Fraunces untuk judul, Manrope untuk isi (Aurum). Font lama Braise/TheFabricant dihapus. |
| Warna | Hanya token Aurum. Status pakai StatusBadge (§4). Tidak ada warna Tailwind langsung (red-500, amber-400) di layar. Pengecualian: dokumen cetak dan PNG, hijau WhatsApp. |
| Ikon | Satu set ikon untuk semua app (usulan: lucide, sudah dipakai Studio). Tidak ada emoji di tombol. Ikon tanpa tulisan hanya untuk tutup, kembali, dan cari di dalam kotak cari. |
| Tinggi tombol | Minimal 44 px di HP supaya mudah diketuk. |

---

## 4. Komponen bersama (dari PR #224)

Semua app memakai komponen yang sama dari `packages/shared/components/aurum/`.
Komponen buatan sendiri per app dihapus setelah halamannya pindah.

| Kebutuhan | Komponen | Menggantikan |
| --- | --- | --- |
| Kerangka layar | `AppShell` | ProduksiLayout, FinanceLayout, AppHeader POS, AppShell Studio, header buatan sendiri |
| Judul halaman | `PageHeader` | 8+ gaya judul |
| Tab | `Tabs` | tab chip buatan sendiri di semua app |
| Cari + filter | `FilterBar` | filter ikon saja, dropdown filter |
| Periode tanggal | `PeriodPicker` | semua pilihan tanggal (§5) |
| Tombol | `Button` (utama, kedua, polos, merah; dengan status memuat) | ±50 gaya tombol |
| Form dalam jendela | `Modal` | ±90 overlay buatan sendiri |
| Konfirmasi | `ConfirmDialog` (hanya untuk yang tidak bisa dibatalkan) | modal hapus per fitur, `window.confirm`, `alert()` |
| Batalkan sesudah aksi | `toast.undo(pesan, batalkan)` | dialog "Yakin?" untuk aksi yang bisa dibalik |
| Pindah sub-halaman | `ChipNav` | halaman hub di antara menu bawah dan halaman kerja |
| Pilih satu dari sedikit pilihan | `ChipSelect` | dropdown 2-6 pilihan |
| Tombol utama di form panjang | `StickyActions` | tombol simpan di ujung halaman yang harus digulir |
| Penjelasan | `InfoTip` (ikon i) | subjudul dan paragraf penjelasan |
| Status | `StatusBadge` | badge warna per fitur |
| Kosong / gagal | `EmptyState` / `ErrorState` + `friendlyError` | teks kosong dan error mentah |
| Kolom isian | `Input` | input buatan sendiri |
| Jumlah (+/−) | `Stepper` | tombol tambah/kurang buatan sendiri |

Status yang dipakai di semua app (StatusBadge):

| Status | Warna | Dipakai untuk |
| --- | --- | --- |
| Menunggu | kuning | transfer, sampel ditinjau, keep belum dikirim |
| Disetujui / Selesai / Lunas | hijau | transfer, WO, kasbon, tagihan bahan, keep dibayar |
| Ditolak / Batal | merah | transfer, sampel, keep |
| Draf | abu | gajian, konten, planning |

Status baru ditambahkan ke `StatusBadge`, tidak dibuat per app.

### 4.1 Alur ringkas dan teks sedikit (2026-12-26)

Masukan Denny: "saya mau yang lebih efektif, alur yang lebih singkat,
ringkas dan jelas", "jangan bertele tele dengan langkah yang panjang", dan
"text2 masih terlalu banyak". Dasar: [wizard hanya untuk tugas jarang](https://www.nngroup.com/articles/wizards/),
[tampilkan yang sering, lipat yang jarang](https://www.nngroup.com/articles/progressive-disclosure/),
[teks cukup dibaca sekilas](https://www.nngroup.com/articles/3-cs-microcopy/),
[POS hanya yang penting](https://www.shopify.com/retail/pos-ui).

1. **Hitung ketukan.** Setiap PR yang mengubah alur menulis jumlah ketukan
   sebelum → sesudah. Alur harian tidak boleh bertambah panjang.
2. **Menu bawah langsung ke halaman kerja.** Tidak ada halaman hub. Sub-halaman
   pindah lewat `ChipNav` di bawah judul.
3. **Tanpa langkah bertahap (wizard) untuk tugas harian.** Satu halaman, bagian
   yang jarang dipakai dilipat ("Opsi lain"). Langkah bertahap hanya untuk
   tugas yang dilakukan kurang dari sebulan sekali.
4. **Tidak ada subjudul halaman.** `PageHeader` tidak lagi menampilkan
   `description`. Maksimal satu baris bantuan per layar; penjelasan lain
   masuk `InfoTip`.
5. **Tidak bertanya "Yakin?" untuk aksi yang bisa dibalik.** Lakukan langsung,
   lalu `toast.undo(...)` dengan tombol "Batalkan". `ConfirmDialog` hanya untuk
   yang tidak bisa dibalik, dan cukup judul pertanyaan tanpa kalimat
   "tidak bisa dikembalikan".
6. **Pilihan terisi sendiri.** Pilihan terakhir, lokasi hari ini, atau
   satu-satunya pilihan langsung terpilih.
7. **Tombol dari Beranda membuka form-nya**, bukan hanya halamannya.
8. **Tombol minimal 44 px** (`Button` semua ukuran).

---

## 5. Angka, tanggal, lokasi (format sama di semua app)

| Hal | Format |
| --- | --- |
| Uang | `Rp 150.000` (spasi setelah Rp, titik ribuan). Angka besar di kartu ringkas: `Rp 1,2 jt`, `Rp 3,4 M`. Bukan "Rp." atau "Rp150000". |
| Jumlah barang | `12 pcs` |
| Tanggal | `24 Des 2026`; dengan hari: `Kamis, 24 Des 2026` |
| Jam | `14.30` (24 jam, WIB) |
| Hari ini | Dihitung dengan jam lokal (`localDateStr`), **tidak pernah** `toISOString()` (POS masih punya 12 tempat yang salah sebelum jam 07.00 WIB). |
| Periode | `PeriodPicker`: Hari ini · 7 hari · Bulan ini · Pilih tanggal. Laporan boleh menambah "Tahun ini". Tidak ada pilihan lain. |
| Lokasi | Gudang · Cideng · Tegalgubug · Ngorder, selalu dari `LOCATION_LABELS` (`packages/shared/lib/marketDay.ts`). Singkatan hanya di tabel sempit, dengan keterangan. Urutan selalu sama: Gudang, Cideng, Tegalgubug, Ngorder. |
| Ukuran | Midi · Midi Jumbo · Gamis · Gamis Jumbo, urutan tetap |
| Kode produk | `D-07-OSK`, huruf kapital, tidak diubah |
| Nomor WhatsApp toko | Dari `storeInfo` bersama, tidak ditulis ulang di app (Catalog masih menulis nomor di 3 file) |

---

## 6. Bahasa (sama di semua app)

1. Bahasa sehari-hari. HPP, CMT, WO, BEP dan Generate tetap ditulis apa adanya.
2. Tombol = kata kerja + benda: "Simpan Kasbon", "Setujui Transfer".
3. Istilah yang bisa membingungkan diberi tombol "?" kecil (penjelasan
   satu kalimat).
4. Pesan error: apa yang gagal + apa yang bisa dilakukan. Lewat
   `friendlyError` bersama. Tidak pernah pesan developer atau pesan server
   mentah.
5. Satu hal = satu nama di semua app (daftar §6.1). Daftar istilah saat ini
   masih di `apps/admin/src/shared/istilah.ts` (dicek 2026-12-25). Rencananya
   dipindah ke `packages/shared/lib/istilah.ts` supaya semua app memakai kata
   yang sama; setelah pindah, semua app mengimpor dari sana.

### 6.1 Daftar istilah lintas app

| Satu nama | Sekarang tertulis | App |
| --- | --- | --- |
| Beranda | Home, Dashboard | Admin, Finance, Studio |
| Riwayat Perubahan | Riwayat, Riwayat & Audit, History | Admin, POS |
| Setujui | Approve | Admin |
| Hitung Stok | Stok Opname | Admin, Finance (Rekonsiliasi Stok) |
| Kirim, Bagikan | Share, ↗ Share, Share Foto | semua |
| Unduh Gambar | Simpan PNG, Unduh PNG, Simpan Gambar | Admin, POS, Finance |
| Petty Cash | Petty, Pettycash, Uang Denny & Wulan Terpakai (sama, kata Denny) | Finance |
| Kasbon Karyawan / Kasbon Vendor | Kasbon (dua hal berbeda dengan nama sama) | Finance / Admin |
| Pengaturan | Setelan, Tarif Upah | Finance |
| Generate (tetap) | Generate, Buat Foto | Studio |
| Pasang di Katalog / Posting ke Instagram | Publish ke Katalog / Terbitkan ke Instagram | Studio |
| Terlaris | Best Seller, Terlaris Minggu Ini | Catalog |
| Kunjungi Toko | Visit Us | Catalog |
| Tanya via WhatsApp | Hubungi via WhatsApp, Kirim via WhatsApp | Catalog, Admin |
| Habis | Sold out, HABIS | Catalog, POS |
| Tersimpan di server / Belum terkirim | Online, Sync, pending, belum tersync | POS |
| QC | QC, QA (`total_qa`) | Finance |

---

## 7. Keterhubungan antar app

Denny: "semua harus connect". Data yang dipakai lebih dari satu app harus
punya **satu sumber**, **satu nama**, dan **satu tempat untuk mengubahnya**.
Tabel ini memetakan data bersama dan masalah yang ditemukan.

| Data | Diubah di | Dibaca di | Masalah sekarang | Usulan |
| --- | --- | --- | --- | --- |
| Produk | Admin (Produk, Batch Produksi), Studio (foto lewat "Publish ke Katalog") | POS, Catalog, Finance (Finishing, QC) | Sudah tercatat di Riwayat Admin sebagai "Publish dari Studio", tapi detail produk Admin tidak menunjukkan foto mana yang dari Studio | Label riwayat jadi "Foto dari Studio dipasang di katalog"; detail produk Admin menandai foto dari Studio |
| Stok | Admin (Hitung, Transfer, Cocokkan), POS (penjualan, retur, keep), Finance (Rekonsiliasi Stok Finishing) | semua | **3 app menulis stok**. Finance mengubah stok Gudang dari form gajian, langkahnya tersembunyi | Tetap boleh, tapi tiap perubahan stok tercatat di Riwayat Perubahan dengan sumbernya, dan langkah di Finance jadi tombol jelas "Masukkan hasil Finishing ke Stok Gudang" (keputusan F3) |
| Lokasi | `LOCATION_LABELS` | semua | Singkatan GD/CD/TG, ejaan beda, peta singkatan dobel di POS | Semua dari `LOCATION_LABELS`; singkatan resmi satu tempat |
| Transfer | Admin (Transfer, Persiapan Pasar) | POS (stok bertambah) | POS tidak menampilkan barang yang sedang dikirim ke pasar | Ide: POS menampilkan "N transfer menuju lokasi ini" (bukan bagian rencana ini) |
| Penjualan | POS | Admin (Laporan › Dasbor, `/laporan/dasbor`), Finance (tidak) | Laporan keuangan penjualan (BEP, untung, utang bahan) ada di POS, bukan di Admin/Finance | Pindah ke Admin › Laporan; POS hanya omset, pcs, transaksi, pasar (keputusan POS-1). Halaman keuangan dan BEP tetap di POS sampai versi Admin siap. |
| Pelanggan | POS dan Admin (tabel yang sama) | — | Dua halaman pelanggan dengan isi dan label beda | Kolom dan label sama di dua app, komponen kartu pelanggan bersama |
| Riwayat Perubahan | semua (`product_history`) | Admin, POS | POS menampilkan semua catatan termasuk HPP dan bahan; Admin menyebut "Riwayat & Audit" | Satu nama; POS hanya menampilkan catatan penjualan, pelanggan dan stok |
| Karyawan | Finance | Admin (kartu jahit) | — | Tetap; Admin hanya membaca |
| CMT | Admin (Kirim, Setor, Invoice, Tandai Dibayar) | Finance (tab CMT gajian, nama vendor diketik bebas) | **Dicatat dua kali** | Vendor CMT di gajian dipilih dari daftar Admin; ambil setoran otomatis nanti (keputusan F2) |
| Kasbon | Finance (karyawan), Admin (vendor CMT) | — | Nama sama untuk dua hal | Nama "Kasbon Karyawan" dan "Kasbon Vendor" |
| Jahit | Admin (Papan Jahit, scan kartu) | Finance (gajian Jahit, scan kartu lagi) | Kartu discan di dua app | Ide: gajian Jahit menawarkan kartu yang sudah diterima di Admin minggu itu (bukan bagian rencana ini) |
| HPP | Admin | POS (ditampilkan ke kasir), Finance | Kasir melihat HPP di setiap produk | HPP tidak tampil di Kasir (keputusan POS-1) |
| Surat jalan | Admin, POS | — | Sudah satu desain (PR #184-#187) | Pertahankan, pindah ke komponen bersama |
| Nomor WA, alamat toko | `storeInfo` | Catalog, POS, Admin | Catalog menulis ulang nomor | Semua dari `storeInfo` |
| Login | Supabase Auth (akun sama) | semua | Keluar tidak seragam | §2.3 |

---

## 8. Cara mengecek sebelum halaman dianggap selesai

Daftar cek per halaman (ditambahkan ke tiap PR halaman):

- [ ] Memakai `AppShell` dan `PageHeader`; judul = nama menu.
- [ ] Tombol utama satu, di kanan header; tombol modal Batal kiri, aksi kanan.
- [ ] Tidak ada overlay, tab, badge atau tombol buatan sendiri.
- [ ] Tanggal lewat `PeriodPicker`, uang/jam/lokasi sesuai §5.
- [ ] Tidak ada huruf kapital semua selain label kecil, tidak ada emoji di tombol.
- [ ] Semua istilah dari daftar §6.1; error lewat `friendlyError`.
- [ ] Tidak ada `window.confirm`, `alert()`, `toISOString()` untuk tanggal lokal.
- [ ] Dicoba di HP (lebar 375 px) dan komputer, tema terang dan gelap.

---

## 9. Keputusan Denny (pedoman bersama, 2026-12-25)

P1: **A** (huruf biasa, kapital hanya label kecil). P2: **A** (satu set ikon garis, tanpa emoji).

Pilihan yang ditimbang:

### Pertanyaan P1 — Gaya huruf

- **A. Huruf biasa untuk judul dan tombol, huruf kapital hanya untuk label
  kecil** — lebih mudah dibaca di HP, terlihat lebih tenang. Kekurangan:
  terasa beda dari gaya Deera sekarang yang banyak huruf kapital.
- **B. Tetap banyak huruf kapital seperti sekarang** — gaya sekarang tetap.
  Kekurangan: sulit dibaca, terutama teks panjang dan angka.

**Rekomendasi: A.**

### Pertanyaan P2 — Satu set ikon

- **A. Satu set ikon garis (lucide) untuk semua app, tanpa emoji** — rapi
  dan seragam, sudah dipakai Studio. Kekurangan: semua ikon buatan sendiri
  diganti.
- **B. Tetap ikon buatan sendiri per app** — tidak ada kerja tambahan.
  Kekurangan: ikon tetap beda-beda antar app.

**Rekomendasi: A.**
