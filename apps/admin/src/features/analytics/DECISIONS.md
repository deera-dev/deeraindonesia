# Keputusan: laporan & saran stok

## Jangan pernah menyarankan tambah stok (2026-12-30, Denny)

- Bahan satu kode dibeli terbatas dan langsung dipotong semua. Motif yang sama
  hampir pasti sudah tidak ada, jadi stok satu kode **tidak bisa ditambah**.
  Habis itu wajar, bukan masalah.
- Semua saran dihitung dari barang yang sudah ada (`stockPlan.ts`):
  - lama nggak laku: bawa ngorder, pindah pasar, atau diskon
  - numpuk di Gudang: bawa ke pasar yang paling cocok
  - kejual di bawah modal: cek harga
  - laris dan mau habis: jangan didiskon, modelnya bisa dibikin lagi pakai
    bahan lain (produksi ulang), kecuali kode itu sudah ada di rencana
- Tiap saran menyebut kodenya dan membuka halaman tempat mengerjakannya.

## Cara hitung (`stockFacts.ts`)

- Pakai stok hari ini dan penjualan 90 hari terakhir, **tidak ikut filter
  tanggal**. Filter pendek bikin kecepatan jualnya tidak berarti.
- **Lama nggak laku:** 30 hari tanpa penjualan. Barang baru (di bawah 45 hari)
  dan yang belum pernah ke pasar dipisah, bukan dihitung nggak laku.
- Kode yang ditandai habis permanen tidak ikut. Barang yang sedang dibawa
  ngorder tetap dihitung sebagai stok.
- **Kejual rugi:** 30 hari terakhir, diskon nota dibagi ke semua barangnya,
  retur tidak dihitung, HPP terbaru dipakai lebih dulu.
- **Prediksi:** hanya minggu penuh Senin sampai Minggu, minimal 4 minggu.
  Minggu yang masih berjalan selalu kelihatan turun.

## Grafik laporan: Warna-warni (2026-12-30, pilihan Denny)

- Satu gambar cuma punya **satu ukuran**. Nggak ada dua sumbu: rupiah dan pcs
  di grafik terpisah. Untung digambar di dalam penjualan, sisanya modal.
- Kotak berwarna cuma buat angka utama. Cideng selalu biru, Tegalgubug selalu
  peach, siapa pun yang lagi paling laku.
- Tiap batang itu tombol. Rinciannya baru keluar kalau dipencet, supaya layar
  pertama tetap ringan, dan bisa dipindah pakai panah.
- Yang belum satu minggu/bulan penuh garisnya putus-putus dan **nggak
  dibandingin**. Pembanding "naik/turun" itu hari sebanyak itu tepat
  sebelumnya, paling panjang 92 hari.
- Barang yang laku waktu HPP-nya kosong dihitung server sebagai untung penuh.
  Layar bilang berapa pcs, dan kalau semuanya kosong ditulis "Belum ketahuan".
- Grafiknya HTML biasa (`shared/components/charts`), tanpa library: tombolnya
  jalan buat jempol, keyboard, dan pembaca layar, dan halamannya lebih enteng.

## Untung ikut diskon nota (2026-12-30, Denny: "Samain sama Dasbor", "Samain sekalian")

- BEP, Laporan Keuangan, dan notifikasi laporan pasar pakai satu hitungan:
  `saleTotals` di `supabase/functions/_shared/sale-totals.ts`. Isinya ngikutin
  `sales_flat()` di database: diskon cuma di nota jual, paling banyak sebesar
  notanya. Retur udah nyimpan harga setelah diskon. Kalau salah satunya diubah,
  ubah dua-duanya.
- Vercel nggak lihat folder `supabase/`. Kalau cuma file itu yang berubah,
  sentuh juga `packages/shared/lib/saleTotals.ts` supaya semua app kebangun.
- Selama fungsi `admin-laporan` belum ngirim diskon buat BEP, angka BEP tetap
  kayak dulu.
