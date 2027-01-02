# Keputusan Desain — Fitur Gajian (Finance)

Dokumen ini menampung alasan desain & aturan bisnis yang sebelumnya numpuk
sebagai komentar panjang di `api.js`/`utils.js`/`hooks.js`. Kode di sana
sekarang cuma menyisakan pointer pendek ke sini (`// lihat DECISIONS.md §N`).
Kalau sebuah keputusan berubah, update di SINI, bukan menulis ulang narasi
panjang di kode.

**Catatan pola berulang:** beberapa fungsi di `api.js` baca/tulis tabel
Supabase milik app lain secara langsung (`jahit_cards`, `produksi_batch`,
`hpp_template` — semua milik Admin). Ini BUKAN pelanggaran Dependency
Inversion — yang dilarang adalah komponen/modul React app lain diimpor
langsung; baca-tulis tabel Supabase yang sama-sama dipakai lintas app itu
sah (lihat CLAUDE.md §4 & §7). Catatan ini tidak diulang lagi per fungsi di
bawah.

## 1. Rekonsiliasi Stok Masuk dari Finishing

**File:** `api.js` (`loadFinishingReconciliation`, `applyFinishingStockIntake`,
`fetchStokMasukLogByKode`) · `utils.js` (`buildReconciliationRow`,
`buildKodeReconciliation`, `buildManualRowsFromLog`,
`newManualReconciliationRow`) · `FinishingStockModal.jsx`

- Form Finishing cuma catat kode + total pcs, tanpa breakdown size/warna —
  padahal `stok_warna` butuh size+warna. Breakdown diambil dari kartu Kanban
  Jahit (`jahit_cards`) berstatus `ready_finishing` untuk kode yang sama.
- **Harus pas dengan finishing** (2026-12-30, Denny: "Benerin"): kode yang
  jumlahnya lebih dari finishing tidak ikut masuk, dan modal bilang kenapa
  (`checkIntake`). Kalau kurang, admin harus mencentang bahwa sisanya rusak
  atau hilang. Kode lain yang pas tetap bisa masuk. Server
  (`20261231_finishing_stock_guard.sql`) menolak hal yang sama, juga kalau
  total stok + terjual + dikirim jadi lebih dari yang difinishing di semua
  minggu atau lebih dari potongannya.
- **Kartu sisa:** kartu yang ukuran/warnanya sudah tidak ada di batch tidak
  dihitung (`currentCards` di `finance-gajian`). Kartu selesai yang mewakili
  potongan itu dihitung dengan ukuran/warna batch yang sekarang.
- **Kartu yang semua bajunya sudah di stok atau terjual** dicatat di
  `stok_masuk_log` dengan 0 pcs, tanpa mengubah status kartu, supaya tidak
  ditawarkan lagi setelah stok opname.
- **Qty ditambahkan** = `max(0, qtyKartu − stokSaatIni − terjualSaatIni)`.
  Terjual termasuk yang sudah dikirim tapi belum lunas (`keep_orders`
  berstatus `terkirim`) —
  kalau hasilnya minus berarti barang sudah kebawa ke pasar/terjual duluan
  sebelum Finishing resmi selesai, jadi tidak usah nambah stok lagi.
- **Baris manual WAJIB mulai kosong** (`""`, bukan `0`) — placeholder saja,
  bukan pre-fill ("saya gamau default 0, maunya placeholder aja").
- **Rekonsiliasi ULANG** (semua kartu kode itu sudah "done"): baris manual
  di-seed dari riwayat `stok_masuk_log` terakhir per size+warna, qty lama
  jadi PLACEHOLDER (bukan value) — supaya admin tidak mulai dari nol tapi
  juga tidak ke-submit ulang otomatis.
- `applyFinishingStockIntake` memanggil RPC `apply_finishing_stock_intake`
  (2026-12-20): per baris increment stok → tandai kartu `done` / CMT
  `selesai` → catat `stok_masuk_log`, semua dalam **satu transaksi**. Kalau
  satu baris gagal, semuanya batal (tidak ada lagi stok setengah masuk).
  Nama pencatat diambil dari akun yang login (`profiles`), bukan dari browser.
- **Terjual per warna** diambil dari RPC `get_sold_summary_by_variant` (sama
  dgn Buku Potongan; baca `warna[].nama` dari item POS, sudah dikurangi
  retur). Dulu pakai `get_sold_qty_by_kode` yang membaca `warna[].warna`,
  padahal POS menyimpan nama warna di `nama` — semua penjualan jatuh ke warna
  `_`, terjual per warna selalu 0, jadi barang yang sudah laku sebelum
  rekonsiliasi ikut ditambahkan lagi ke Gudang (Des 2026: ±500 pcs lebih di
  ±40 kode baru). Stok saat ini juga ikut menghitung kolom `ngorder`.
- **Anti dobel:** saat Konfirmasi, stok & terjual diambil ULANG dari server
  (bukan angka saat modal dibuka), dan tiap baris dicek dulu di
  `stok_masuk_log` (per kartu / setoran CMT / baris manual per gajian
  finishing + kode + ukuran + warna). Baris yang sudah pernah masuk dilewati,
  baru sisanya dikirim ke RPC di atas.
  Kasus 5 Des 2026: Konfirmasi gagal di tengah, modal tetap terbuka, ditekan
  lagi 17 menit kemudian → semua baris masuk dua kali (+183 pcs).

### 1a. Batch baru sudah masuk Gudang sejak disimpan

**File:** `20270101_production_fills_stock.sql` · `packages/shared/lib/batchStock.ts` ·
`fromBatchFor` dan `buildReconciliationRow` di `utils.ts` · `components/gudangText.ts`

- **Permintaan Denny (2026-12-31):** produksi baru "langsung aja masukin ke stok gudang, nanti baru
  dicek konfirmasinya ketika gajian dan stok opname". Untuk batch ini tombol "Masukkan ke Stok
  Gudang" cuma mencocokkan. Batch yang dibuat sebelum SQL-nya dipasang tetap memakai §1.
- **Difinishing 38 dari potongan 40:** barisnya dikurangi jadi 38, Gudang berkurang 2. Tidak pernah
  jadi 38 + 20 kalau yang 20 sudah ditransfer.
- **Yang sudah keluar dari Gudang** (transfer yang disetujui, terjual, dipindah) sudah dicek, jadi
  tidak pernah ditarik lagi. Stok lama di ukuran dan warna yang sama dianggap keluar duluan.
- **Kartu lebih banyak dari finishing** ditahan dan admin yang memilih: kurangi kalau rusak atau
  hilang, hapus barisnya kalau belum selesai. Tidak diisi otomatis, karena kartu yang selesainya
  terbagi dua minggu akan hilang sisanya dari stok.
- **Sudah dihitung waktu stok opname** = selesai. Gajian mencatat kartunya, stoknya tidak diubah.
- Angka akhirnya dihitung server. Angka di layar cuma perkiraan dari `get_batch_stock`. Sebelum
  SQL-nya dipasang fungsi itu belum ada, dan semuanya jalan seperti §1.

## 2. Sinkronisasi Otomatis Kartu Jahit Kanban dari Finalisasi Gajian

**File:** RPC `sync_jahit_cards_from_gajian` (dipanggil di dalam
`finalize_gajian`, `supabase/migrations/20261219_gajian_atomic_rpc.sql`).
Versi JS lama di `utils.ts` (`buildJahitContributionsByKode`,
`buildJahitCardSync`) sudah dihapus, begitu juga potong kasbon dari browser
(`applyKasbonDeductionFromGajian` dan hook-nya).

**Sejak 2026-12-20:** finalisasi, potong kasbon, isi ulang petty cash dan
sinkron kartu Jahit berjalan dalam **satu transaksi** di server. Kalau sinkron
kartu gagal, finalisasi juga batal (dulu finalisasi tetap tersimpan dan error
baru muncul sesudahnya). Poin "Trigger & urutan" di bawah adalah catatan
versi lama.

**Sejak 2026-12-30** (`20261231_lock_keeps_other_sewers_cards.sql`): sync cuma
untuk jahitan yang **diketik tangan** (tanpa `jahit_card_id`). Kartu hasil scan
sudah ditandai `save_gaji_jahit`; dulu ikut dihitung lagi, sehingga kartu
penjahit lain dengan kode yang sama ikut `done`, namanya ketimpa, dan
setorannya tidak ditawarkan lagi untuk digaji. Sekarang yang boleh diambil cuma
kartu milik penjahit itu sendiri, lalu kartu yang belum dipegang siapa pun.
Kartu penjahit lain, kartu di vendor CMT, dan kartu yang qty-nya lebih besar
dari sisa yang digaji tidak disentuh. Aturan matching di bawah yang
bertentangan dengan ini sudah tidak berlaku. Tes:
`scripts/tes-lokal/lock-sewing-cards.sql`.

**Latar:** admin sering kekurangan tangan untuk jalanin papan Jahit manual
(assign penjahit → geser On Progress → Ready Finishing → tandai Selesai),
kartu suka kelewat/menumpuk. Begitu Finance sudah mencatat gaji Jahit
(siapa kerjain kode apa, berapa pcs) DAN Finishing kode yang sama di
periode yang sama, itu sudah cukup bukti kartu selesai — papan Jahit
disinkron otomatis saat Finalisasi Gajian.

- **Trigger & urutan:** dipanggil dari `useFinalizeGajian`, PALING TERAKHIR
  (setelah totals, kasbon, reimburse pettycash) — supaya transaksi finansial
  yang penting tetap sukses duluan kalau langkah sync ini gagal.
- **Error handling:** SENGAJA gagal-keras (error dilempar, tidak ditelan) —
  kebalikan dari sync Kancing HPP (§4) — supaya admin tahu kalau papan Jahit
  perlu dicek manual.
- **Idempotent:** aman dipanggil berulang untuk periode yang sama — kartu
  yang sudah `done` tidak pernah diambil lagi.
- **Aturan matching** (dikonfirmasi Denny lewat opsi "Recommended"):
  - Kartu diurutkan `created_at` ASC — kartu paling lama dibuat diselesaikan
    duluan.
  - Total qty yang ditandai selesai = sebanyak angka di gaji Jahit untuk
    kode itu. Sisa kartu (reject / belum sempat dijahit semua) DIBIARKAN —
    tidak dipaksa selesai, supaya reject tetap kelihatan/bisa ditelusuri.
  - Warna/ukuran kartu diabaikan sepenuhnya — murni ikuti ANGKA per
    penjahit ("tidak peduli warna siapa penjahit yang mengerjakan").
  - Kalau kode yang sama dikerjakan >1 penjahit: penjahit pertama
    "menghabiskan" kartu-kartu awal sejumlah qty-nya, baru lanjut ke
    penjahit berikutnya (urutan ikut urutan baris gaji Jahit).
  - Satu kartu = satu unit ATOMIK, tidak dipecah lintas 2 penjahit — kalau
    qty kartu melebihi sisa kuota penjahit saat ini, kartu itu tetap
    sepenuhnya "milik" penjahit itu. Ini bisa menghasilkan atribusi yang
    sedikit tidak presisi kalau angkanya tidak pas — trade-off yang
    diterima demi kesederhanaan aturan.

## 3. Kancing per-pcs & Lubang (Finishing)

**File:** `utils.js` (`calcKancingQty`, `deriveKancingPerPcs`,
`calcLubangQty`, `newProduk`)

- Field Kancing diisi PER PCS (dulu total manual, admin harus kalikan
  sendiri) — total dihitung otomatis (`jumlah × kancing_per_pcs`).
- Lubang: opsional per produk (toggle `pakai_lubang`), qty-nya field
  terpisah dari Kancing (`lubang_per_pcs`) — jumlah lubang tidak selalu
  sama dengan jumlah kancing.
- `deriveKancingPerPcs`: fallback untuk record lama yang cuma nyimpan total
  `kancing_qty` tanpa `kancing_per_pcs` (dibuat sebelum fitur per-pcs ada) —
  supaya buka-edit record lama tidak kehilangan nilai kancing.

## 4. Sinkronisasi Dua-Arah Kancing HPP ↔ Finishing

**File:** `api.js` (`fetchKancingHppByKode`, `syncKancingHppFromFinishing`)
· `hooks.js` (`useSaveFinishing`) · `FinishingForm.jsx` (`deriveItem`)

"Kalau di HPP kancingnya sudah tertulis, otomatis default value di
Finishing — begitupun sebaliknya, kalau HPP kancingnya belum ada, lalu di
Finishing diinput, otomatis HPP-nya ikut terisi."

- **Arah HPP → Finishing:** `fetchKancingHppByKode` + fallback placeholder
  di `FinishingForm.jsx` (`deriveItem`). Bukan pre-fill paksa.
- **Arah Finishing → HPP:** `syncKancingHppFromFinishing`, dipanggil
  setelah `saveFinishing` sukses. HANYA update kalau: (1) Template HPP kode
  itu SUDAH ADA — tidak auto-create, karena Template HPP butuh banyak field
  lain yang tidak diketahui Finance; DAN (2) `kancing_qty` template masih
  KOSONG/0 — tidak pernah menimpa nilai yang sudah sengaja diisi admin
  Produksi.
- **Error handling:** SENGAJA ditelan diam-diam (try/catch lokal di
  `useSaveFinishing`) — kebalikan dari sync Jahit Kanban (§2). Penyimpanan
  Finishing sendiri sudah pasti sukses saat baris ini jalan; kalau errornya
  dilempar ke atas, toast "Gagal: ..." jadi menyesatkan (seolah Finishing
  gagal tersimpan, padahal cuma sinkronisasi HPP pelengkapnya yang gagal).
  Ini murni kenyamanan pengisian form, jadi lebih aman gagal senyap.

## 5. Auto-isi Jumlah QC dari Total Finishing

**File:** `utils.js` (`sumFinishingItemsJumlah`) · `QCForm.jsx`

"Diambil dari total baju yang telah selesai di finishing ... dengan opsi
bisa edit." Dijumlah dari SEMUA kode di satu entri Finishing periode ini
(bukan per-kode) — contoh: kode 001 20pcs + 002 5pcs + 003 10pcs = 35pcs
total, auto-isi Jumlah QC saat tambah entri baru (bukan saat edit).

## 6. Auto-select Dropdown 1 Opsi

**File:** `utils.js` (`autoSelectIfSingle`) · `FinishingStockModal.jsx`

"Untuk setiap dropdown, kalau pilihannya hanya ada 1 opsi, maka otomatis
terpilih, tetapi jika lebih dari 1 jangan ada yang dipilih dulu." Dipakai
untuk dropdown Ukuran/Warna baris manual — produk dengan 1 varian ukuran
atau 1 warna langsung terisi otomatis.

## 7. Upah Tukang Jahit — Dua Sumber

**File:** `api.js` (`fetchUpahJahitByKode`, `fetchUpahJahitHistoryByKode`)
· `hooks.js` (`useUpahJahitMap`, `useUpahJahitHistoryMap`) · `JahitForm.jsx`

- `fetchUpahJahitByKode`: estimasi dari `produksi_batch.upah_jahit`, ambil
  batch TERBARU per kode.
- `fetchUpahJahitHistoryByKode`: upah AKTUAL yang benar-benar sudah pernah
  dibayar (riwayat `gaji_jahit.kartu_items`) — ini PRIORITAS UTAMA saat
  auto-isi "Upah/pcs" di `JahitForm`, supaya karyawan berbeda yang
  mengerjakan kode yang sama otomatis dapat upah konsisten dengan histori
  pembayaran nyata, bukan sekadar estimasi produksi yang mungkin belum
  pernah dibayarkan.

## 8. Kode dan Jumlah di Finishing

**File:** `finishingLeft.ts` · `api.ts` (`fetchUnpaidFinishing`, `fetchFinishingStatus`) ·
`hooks.ts` (`useUnpaidFinishing`) · `FinishingForm.tsx` · `FinishingCodes.tsx` ·
`AddFinishingSheet.tsx`

- **Sumbernya catatan produksi, bukan Jahit minggu ini** (2027-01-02, Denny: "jahit bakal di scan
  sama di hari sabtu, jadi gimana cara taunya jahit minggu ini?"). Jahit minggu ini cuma menaikkan
  urutan, tidak pernah jadi syarat.
- **Pcs = total potongan − finishing yang sudah dicatat di semua minggu**, siapa pun orangnya.
  Isi entri minggu ini sendiri tidak dihitung sebagai sudah digaji.
- **Yang ditawarkan:** produksi 12 minggu terakhir (`OFFER_WEEKS`) dan barang vendor yang belum
  digaji. Kode yang semua barangnya sudah masuk stok tidak ditawarkan (`settled`), karena selisihnya
  rusak atau hilang, atau finishing lamanya tidak pernah dicatat. Kode lain tetap bisa dicari lewat
  "+ Tambah kode lain", dan sisanya ikut terisi.
- **Tidak ada yang masuk sendiri.** Kode masuk setelah ditekan. Angka yang sudah diubah atau
  disimpan tidak pernah ditimpa, dan lebih dari sisanya cuma diberi peringatan.
- CMT Full tidak punya batch produksi, jadi tidak muncul di sini.

## 9. "Beli Gas" & "Persiapan ATK" (Ringkasan Gaji)

**File:** `utils.js` (`BELI_GAS_LABEL`, `BELI_GAS_AMOUNT`,
`PERSIAPAN_ATK_LABEL`, `otherTambahan`, `buildTambahanPayload`,
`attachGasAtkToPerKaryawan`, `buildPerKaryawanMap`) · `TabRingkasan.jsx` ·
`ShareModal.jsx` · `GajianShareCard.jsx`

Checkbox "Beli Gas" (nominal tetap Rp100.000) + input manual "Persiapan
ATK" (placeholder, bukan default 0), selain "Uang Denny & Wulan Terpakai"
(§10) yang sudah ada.

**Desain:** SENGAJA tidak menambah kolom baru di `gajian_minggu` — dua-duanya
disimpan sebagai entri biasa di kolom `tambahan` (jsonb array) yang sudah
ada, dengan label baku, supaya otomatis ikut kehitung di
`sumTambahan`/`calcTotalRequest` dan otomatis muncul di ringkasan & teks WA
(`generateWAText` sudah iterasi `tambahan` generik) — tanpa ubah skema atau
logic totals. `otherTambahan()` memisahkan keduanya dari daftar "Tambahan
Lain" freeform supaya tidak diedit dari dua tempat berbeda.

**Atribusi ke rincian karyawan (2026-11-19):** selain tetap tampil di
"Tambahan & Potongan" (ringkasan atas), Beli Gas & Persiapan ATK JUGA
ditambahkan ke rincian karyawan di "Rincian Per Karyawan" pada ShareModal/
GajianShareCard — supaya kelihatan uang itu dipegang siapa, bukan cuma
angka ringkasan:
- **Beli Gas** → karyawan Finishing periode itu (Finishing sudah wajib
  pilih karyawan sejak commit `55dd64f`/migrasi
  `20261109_add_karyawan_id_to_gaji_finishing.sql`).
- **Persiapan ATK** → karyawan QC dengan total upah TERBESAR periode itu
  (kalau ada >1 baris `gaji_qc` dengan karyawan berbeda).
- `attachGasAtkToPerKaryawan()` murni post-process di atas hasil
  `buildPerKaryawanMap()` — dipanggil SEKALI di `ShareModal.jsx` lalu hasil
  yang sama dipakai baik oleh `generateWAText` maupun `GajianShareCard`,
  supaya teks WA dan gambar share selalu konsisten. Butuh field `tim` dari
  tabel `karyawan` ikut di-select di semua `fetch*ForRincian` (lihat
  `api.js`) supaya tiap entri tahu tim-nya sendiri.
- `buildPerKaryawanMap()` sekarang men-sort hasil per grup tim (Potong →
  Jahit → Finishing → QC → lainnya) alih-alih murni total desc — dipakai
  `GajianShareCard` untuk kasih border pemisah tiap pergantian grup di
  "Rincian Per Karyawan". Urutan/atribusi ini SENGAJA hanya diterapkan di
  ShareModal/GajianShareCard (hasil akhir yang dibagikan), bukan di panel
  live `PerKaryawan.jsx` — supaya total yang tampil saat masih mengisi data
  tidak dianggap final sebelum Beli Gas/ATK beneran ditentukan di tab
  Tambahan.

## 10. "Uang Denny & Wulan Terpakai" (Reimburse Petty Cash)

**File:** `utils.js` (`pettycashTerpakaiFromSaldo`) · `hooks.js`
(`usePettycashTerpakai`, `useFinalizeGajian`) · `TabRingkasan.jsx`

- = bagian saldo Petty Cash yang **MINUS** (saldo = total isi − total
  keluar) — BUKAN total pengeluaran "keluar" all-time. Artinya pengeluaran
  petty cash sudah melebihi topup, selisihnya sudah ditalangi dari kantong
  Denny & Wulan dan perlu diganti lewat gajian minggu ini. Saldo
  positif/nol → hasilnya 0 (tidak ada yang perlu diganti).
- Dipakai switch "Tambahkan Pettycash?" di `TabRingkasan` (default ON) —
  saat menyala, nilai Pettycash otomatis mengikuti angka ini, tidak diketik
  manual.
- `useFinalizeGajian` otomatis mencatat isi-ulang Petty Cash sebesar angka
  ini saat finalisasi — dulu ini langkah manual terpisah (buka halaman
  Petty Cash, catat "Isi Ulang" senilai yang sama) supaya saldo tidak terus
  minus/dobel dihitung minggu berikutnya.

## 11. Urutan Operasi Finalisasi Gajian

**File:** `hooks.js` (`useFinalizeGajian`)

`finalizeGajian` (kunci status + totals) → terapkan tiap potongan kasbon
sebagai cicilan (`features/kasbon`) → reimburse pettycash (§10) → sync
Jahit Kanban (§2, PALING TERAKHIR, boleh gagal tanpa membatalkan yang di
atas). Aman dipanggil cuma sekali per periode karena tombol "Finalisasi
Gajian" hilang begitu `gajian.status === "final"` (lihat `TabRingkasan.jsx`).

## 12. "Cek dan kunci" (2026-12-29, gabungan Tambahan + Ringkasan)

**File:** `CekKunci.tsx` · `TambahanPanel.tsx` · `DibayarKe.tsx` ·
`KasbonChips.tsx` · `RingkasanTotals.tsx` · `autosaveTambahan.ts` ·
`hooks.ts` (`useRingkasanValues`, `useRingkasanDraftField`) · `store.ts`

- Satu halaman: tambahan (chip), siapa dibayar berapa, potongan kasbon, lalu
  Kunci dan Bagikan. Alamat lama `?bagian=Tambahan` dan `?bagian=Ringkasan`
  tetap membuka halaman ini.
- **Halaman depan (2027-01-02, Denny: "ini ringkasan liat dimana? sama masukin gas atk dll
  dimana?")** sekarang punya keduanya: "Gas, ATK, dan tambahan" (`WeekExtras.tsx`, isinya
  `TambahanPanel` yang sama) dan "Ringkasan minggu ini" (`RingkasanTotals`). Tombolnya "Lanjut cek",
  karena "Cek & kunci" kebaca seperti langsung mengunci. Total di bawah menyebut kalau sudah
  termasuk kas atau tambahan; hitungannya tidak berubah.
- Di halaman depan, sisa ketikan di HP baru dikirim setelah bagian tambahannya dibuka.
- Satu sumber nilai: `useRingkasanValues(gajianId, gajian)`. Isian disimpan di
  Zustand persist (`gajian_ringkasan_draft_v1`, per gajianId) dan dikirim ke
  server sendiri 1,2 detik setelah perubahan terakhir.
- Mengunci menunggu simpanan yang sedang berjalan (`settle`), supaya simpanan
  itu tidak masuk sesudah gajian dikunci. Isi yang dikirim saat mengunci sama
  dengan isi autosave.
- Isian lokal baru dihapus setelah minggu ini selesai dimuat ulang dari server.
  Kalau dihapus lebih dulu, potongan kasbon kedua yang ditekan cepat membuang
  yang pertama.
- Autosave dan Kunci mati sampai kasbon, petty cash, dan total gaji termuat
  (`ready`). Kasbon yang gagal dimuat bukan berarti "tidak ada kasbon".
- Isi yang sama dengan yang di server tidak disimpan. Baris "+ Lain" yang masih
  kosong tidak masuk isian lokal, jadi tidak hilang sendiri.
- Nominal per orang di sini TIDAK termasuk Beli Gas/ATK (§9). Halaman cuma
  menyebut berapa yang dipegang orang itu, karena teks WA menambahkannya.

## 13. Tambahan Manual saat edit entri gajian

**File:** `utils.js` (`calcSavedManual`, `resolveManual`) · keenam form tim ·
`ManualTersimpan.jsx`

- Tabel `gaji_*` cuma menyimpan `total_upah`, tanpa kolom khusus tambahan
  manual. Nominalnya dihitung balik: `total_upah` tersimpan − upah sistem dari
  isi entri yang tersimpan (rumus yang sama dengan baris "Tambahan manual" di
  rincian).
- Kolom keterangannya dihapus dari semua form (2026-12-29): tabel `gaji_*` tidak
  punya kolom untuk itu, jadi isinya selalu hilang.
- Kolom nominal tetap mulai kosong. Kosong = nominal lama dipertahankan, isi
  angka = diganti, isi 0 = dihapus. Dulu kosong dihitung 0, jadi edit apa pun
  menghapus tambahan manual dan upahnya kurang.
- Di Jahit dan Finishing, "Batalkan Tambahan Manual" menghapus nominalnya. Di
  form lain tombolnya cuma menutup bagian itu.
- Kalau tarif di Pengaturan berubah setelah entri disimpan, selisihnya ikut
  terbaca sebagai tambahan manual, jadi menyimpan ulang tidak mengubah upah.
  Mau pakai tarif baru: isi 0.

## 14. Jahit: satu daftar untuk semua penjahit (2026-12-29)

**File:** `jahitTeam.ts` · `jahitDraft.ts` · `TabJahit.tsx` · `SewerRow.tsx` ·
`AddCardsSheet.tsx` · `KartuSheet.tsx` · `TeamScanner.tsx` · `KartuScanner.tsx`

- Halaman mengambil setoran tiap penjahit sekaligus (satu panggilan per orang).
  Yang disimpan tetap satu entri per orang, dengan isi yang sama seperti dari
  `JahitForm` (`buildJahitPayload` dipakai dua-duanya).
- Kalau orangnya sudah punya entri minggu ini, kartu baru ditambahkan ke entri
  itu, bukan jadi entri kedua. Karena itu tombol simpan mati selama entri
  minggu ini belum termuat.
- Kartu tanpa upah di batch tetap dihitung Rp 20.000 seperti sebelumnya, tapi
  sekarang ditandai dan orangnya tidak ikut tercentang sampai upahnya dipilih.
- Gajian final tidak menawarkan setoran, supaya setoran minggu ini tidak masuk
  ke minggu yang sudah dikunci. Entri di dalamnya cuma bisa dibaca (§15).
- Sebelum menyimpan, entri minggu ini dan setoran diambil ulang
  (`jahitTeamFresh.ts`). Kartu yang sudah digaji dari HP lain dilewati dan
  disebut di pesan, sisanya digabung ke entri terbaru. Dua HP yang menekan di
  detik yang sama masih bisa lolos; itu cuma bisa dicegah di `save_gaji_jahit`.
- Upah pilihan, hasil scan, kartu yang dikeluarkan, dan centang disimpan per
  gajian (`jahitTeamStore.ts`, `gajian_jahit_draft_v1`). Kartu yang sudah
  digaji dibuang dari situ.
- **Nambah kartu (2027-01-02, Denny: "nambahin kartunya bingung")** cuma lewat satu tombol,
  "+ Tambah kartu", di atas, di tiap penjahit, dan di dalam rinciannya. Semuanya membuka
  `AddCardsSheet.tsx`: siapa, kode (ketik angkanya), pcs per warna sekaligus, upah. Satu warna
  tetap satu kartu. "Ketik", "+ Ketik kartu", "+ Warna lain", dan "Ambil setoran" dihapus.
- Kartu ketikan menunggu di daftar yang sama dengan hasil scan sampai "Masukkan", jadi orang yang
  sudah masuk gajian tidak pernah dapat entri kedua. Namanya `draftId`, dan ikut disimpan sebagai
  `typed_id` di `kartu_items`: kalau jawaban simpan hilang di jalan, kartu itu dikenali sudah masuk
  dan tidak dibayar dua kali. Server tidak membaca `typed_id`.
- Upah kartu ketikan: upah terakhir kode itu, lalu upah di batch. Kalau dua-duanya kosong harus
  dipilih. Dulu diam-diam Rp 20.000.
- "Cek dan kunci" dan kotak Jahit menyebut penjahit yang kartunya belum masuk gajian, karena kartu
  yang masih menunggu tidak ikut dibayar.
- `ScanKartuModal` berhenti setelah satu kartu, jadi `KartuScanner` memasangnya
  ulang sampai tombol Selesai ditekan.

## 15. Gajian yang sudah dikunci tidak bisa diubah (2026-12-30)

**File:** `lock.tsx` · `EntryCard.tsx` · keenam `Tab*.tsx` ·
`GajianDetailPage.tsx` · `api.ts` (`changeWeek`, `isLockedError`) ·
`queries.ts` (`refreshIfLocked`) ·
`supabase/migrations/20261231_lock_final_gajian.sql`

- Sebelumnya `status = 'final'` cuma menahan kunci kedua. Entri keenam tim,
  tambahan, dan potongan kasbon masih bisa ditambah, diubah, dan dihapus, jadi
  "Dibayar ke" dan teks WA bisa beda dengan total yang dikunci.
- **Server:** trigger `lock_final_gajian` di enam tabel `gaji_*` dan
  `gajian_minggu` menolak perubahan dari aplikasi, lewat jalan mana pun (edge
  function, RPC, atau tabel langsung). Dua HP: simpanan yang datang saat gajian
  sedang dikunci menunggu, lalu ditolak. SQL Editor dan service role tetap bisa,
  buat perbaikan data.
- **Aplikasi:** tombol tambah, Ubah, dan Hapus hilang. Kalau server menolak
  karena dikunci dari HP lain, minggu itu dimuat ulang dan ikut terkunci di layar.
- **Tetap boleh:** lihat, Bagikan, "Masukkan ke Stok Gudang" (cuma menyentuh stok
  dan kartu, bukan upah), dan bayar kasbon di halaman Kasbon. Untuk memperbaiki
  isinya, buka kuncinya dulu (§16).
- Tes database: `scripts/tes-lokal/locked-gajian.sql`.

## 16. Buka kunci mengembalikan kasbon dan kas (2026-12-30)

**File:** `components/BukaKunciModal.tsx` · `CekKunci.tsx` ·
`GajianListPage.tsx` · `supabase/migrations/20261231_unlock_final_gajian.sql`

- `unlock_gajian` membatalkan yang dilakukan kunci: tiap potongan kasbon dan
  catatan isi kas, semuanya atau tidak sama sekali. Tanpa `p_apply` fungsi yang
  sama cuma melaporkan apa yang akan balik; itu isi jendela konfirmasinya.
- `finalize_gajian` sekarang mencatat potongan dan id catatan kas di
  `gajian_minggu.lock_effects`. Minggu yang dikunci sebelum ini dicari dari
  keterangannya ("Potongan gajian <tanggal>"), jadi bisa dibuka juga selama
  catatannya masih utuh.
- **Ditolak, bukan ditebak:** potongan kasbon atau isi kas yang diubah setelah
  dikunci. Pesannya menyebut apa yang harus disamakan dulu.
- **Tetap boleh:** kasbon dibayar lagi setelah dikunci (cuma potongan minggu itu
  yang balik), kasbon atau catatan kas yang sudah dihapus (dilewati, disebut di
  jendelanya).
- **Tidak ikut balik:** stok yang sudah masuk gudang, dan kartu jahit yang
  ditandai selesai waktu dikunci. Kunci kedua tidak menandai kartu lagi.
- Siapa dan kapan dicatat di `unlock_log` di minggunya, bukan di riwayat Admin,
  karena staf Admin tidak perlu lihat angka gaji. Kolom itu juga tanda bahwa
  server sudah bisa; sebelum SQL dijalankan tombolnya diganti keterangan.
- "Hapus periode" untuk minggu yang dikunci ditolak di layar dan di server: buka
  kuncinya dulu, supaya potongan kasbonnya balik. Kartu jahit di minggu yang
  dihapus sekarang ikut dilepas.
- Tes database: `scripts/tes-lokal/unlocked-gajian.sql`.
