# Audit 7 Prinsip UX — apps/admin (M4)

> 2026-12-12, sesi refactor. Cakupan: semua komponen `.tsx` non-test di
> `apps/admin/src`. Metode: pindai kode otomatis (skrip, bisa diulang) +
> baca kode. **Belum** dicek di browser dalam keadaan login (sesi ini tidak
> punya akun/env), jadi poin yang butuh mata manusia ditandai "perlu dicek".

## Ringkasan

| # | Prinsip | Status | Temuan |
| - | ------- | ------ | ------ |
| 1 | Berpusat pada pengguna | perlu dicek | Tidak bisa dinilai dari kode saja. |
| 2 | Intuitif | perlu dicek | Sama. Kandidat dicek: form besar (`ProductForm`, `HPPForm`, `BatchForm`, `WorkOrderModal`). |
| 3 | Navigasi konsisten | ✅ | Semua halaman memakai `AdminSidebar` + `AdminBottomNav` (atau `ProduksiLayout` yang membungkus keduanya). Routing sekarang TanStack Router (PR #143), path tidak berubah. |
| 4 | Umpan balik cepat | 🟡 | Tombol simpan/hapus umumnya punya state loading/disabled + toast. Belum ada pengecekan otomatis per tombol; Aurum `Button` (`loading` bawaan) belum dipakai di Admin. |
| 5 | Kecepatan | 🟡 | Code-splitting per halaman ✅ (`lazyRouteComponent`, commit ini): JS awal Admin turun dari 2.776 kB (787 kB gzip) jadi 611 kB (181 kB gzip), −77%. Belum ada budget/pengukuran otomatis (Lighthouse). |
| 6 | Aksesibilitas | 🟡 | Diperbaiki: 57 tombol ikon tanpa label. Sisa: 17 elemen non-button yang bisa diklik. |
| 7 | Copywriting | 🟡 | 9 tempat menampilkan pesan error mentah dari server. |

## 6. Aksesibilitas

**Sudah diperbaiki (commit ini):** 56 tombol tutup `×`/`✕` di header modal
dapat `aria-label="Tutup"`, 1 tombol hapus foto di `PlanningForm` dapat
`aria-label="Hapus foto"`. Sebelumnya pembaca layar membacakan "times" /
"multiplication sign". Teks tombol tidak berubah, jadi tampilan sama.

**Belum (butuh ubah markup, perlu dicek visual):** elemen `div`/`span`/`tr`
dengan `onClick` tanpa `role`/`tabIndex` — tidak bisa dijangkau keyboard:

- `shared/components/PhotoLightbox.tsx:28`, `shared/components/OverflowMenu.tsx:37`
- ~~`pelanggan/components/PelangganDetailModal.tsx:55`~~ ✅ sudah `<button>`, ~~`pelanggan/components/PelangganPage.tsx:98`~~ ✅ sudah tidak ada
- `produksi-bahan/components/BahanCard.tsx:70`
- `history/components/HistoryPage.tsx:148`, `:201`
- `stok-opname/components/ProductPhotoBanner.tsx:35`
- `produksi-hpp/components/HPPForm.tsx:451`, `HPPCard.tsx:30`, `:56`
- `ngorder/components/NgorderSheet.tsx:73`
- `produk/components/ProductCard.tsx:167`, `SizeSection.tsx:27`, `:47`
- `blast/components/BlastHistoryList.tsx:61`
- `analytics/components/tabs/ProductionTab.tsx:159`

Sebagian adalah backdrop/lightbox (wajar), sisanya kartu yang bisa
di-tap. Perbaikan yang disarankan: ganti jadi `<button type="button">`
atau tambah `role="button" tabIndex={0}` + `onKeyDown` Enter/Spasi.

## 7. Copywriting

Pesan error mentah (`error.message` dari Supabase/PostgREST, bisa
berbahasa Inggris/teknis) tampil langsung ke staff:

- ~~`pelanggan/components/PelangganPage.tsx:135`~~ ✅ sudah tidak ada
- ~~`history/components/HistoryPage.tsx:44`, `:121`~~ ✅ `friendlyError` (PR #350)
- `pasar-restock/components/PasarRestockPage.tsx:326`
- `produk/components/AdminPage.tsx:126`, `:217`
- `buku-potongan/components/BukuPotonganPage.tsx:97`
- ~~`trafik-katalog/components/TrafikKatalogPage.tsx:93`~~ ✅ (PR #349)
- ~~`notifikasi/components/NotifikasiPage.tsx:43`~~ ✅ (PR #349)

Saran (sesuai README Aurum "bilang apa yang salah & cara benerinnya"):
satu helper bersama, mis. `friendlyError(err, "memuat data pelanggan")`
→ "Gagal memuat data pelanggan. Periksa koneksi internet lalu coba lagi.",
detail teknis tetap ke `console.error`. Belum dikerjakan karena kalimat
per tempat sebaiknya disetujui dulu.

## Tahap 6: modal Aurum di Ngorder, Pengiriman, Pelanggan, Blast, Stok Opname

> 2026-12-26. Cek per prinsip untuk halaman yang dikerjakan di PR #373–#387.
> Masih dari kode dan test, belum dicek di browser.

Modal yang tadinya dibuat sendiri sekarang memakai `Modal` Aurum:

- **Ngorder**: Detail Toko, Kirim Sampel, Form Toko, Catatan Kunjungan, Cari Toko.
- **Jadwal**: Detail dan Form Jadwal.
- **Pengiriman**: Form dan Daftar Penerima.
- **Pelanggan**: Detail Pelanggan.
- **Blast**: Template dan Detail Kampanye.
- **Stok Opname**: Riwayat Selisih, Lembar Hitung per Produk, Lembar Hitung Semua Lokasi.

| # | Prinsip | Hasil |
| - | ------- | ----- |
| 1 | Berpusat pada pengguna | perlu dicek di HP. Lembar hitung Stok Opname tetap menjaga alur kasir/staf: Enter pindah kolom, dan peringatan "belum disimpan" muncul sebelum lembar ditutup. |
| 2 | Intuitif | Semua modal sekarang sama bentuknya: judul di atas, tombol aksi di footer, dan tombol Tutup di pojok yang sama. |
| 3 | Navigasi konsisten | ✅ Esc, klik scrim, dan tombol Tutup bekerja sama di semua modal. Modal bertumpuk (Kirim Sampel di atas Detail Toko, Form Jadwal di atas Detail Jadwal) menutup yang paling atas dulu. Tombol back HP tetap lewat `useBackButtonClose`. |
| 4 | Umpan balik cepat | ✅ Tombol simpan memakai `Button` dengan `loading`, menggantikan teks "Menyimpan…" buatan sendiri. Modal tidak bisa ditutup selama menyimpan, di Form Toko, Form Jadwal, Template Blast, dan Kirim Sampel. |
| 5 | Kecepatan | tidak berubah. |
| 6 | Aksesibilitas | ✅ Ada `role="dialog"` + `aria-label` judul. Fokus terkunci di dalam modal dan kembali ke tombol pembuka setelah ditutup. Beberapa kolom input diberi label `htmlFor` dan tinggi 44px. |
| 7 | Copywriting | Judul dan teks tombol tidak berubah. |

**Perbaikan kecil:** tanggal awal Kirim Sampel kini memakai tanggal lokal, bukan
`toISOString`. Sebelumnya, sebelum jam 07.00 WIB yang terisi tanggal kemarin.

**Sengaja belum diubah:**

- `SuratJalanPengiriman`, pratinjau surat jalan untuk cetak/PNG.
- Foto layar penuh di `ProductPhotoBanner`.

**Masih ada:** `PengirimanForm` menampilkan `err.message` mentah saat gagal
simpan. Perlu diganti dengan `friendlyError`.

## Cara mengulang pemindaian

Skrip Python kecil (regex atas `<button>`, `<img>`, elemen `onClick`, dan
`.message}`) — pola yang dicari tercantum di tiap bagian di atas.
