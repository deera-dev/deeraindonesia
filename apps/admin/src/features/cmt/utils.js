export function newSetoranFullItem() {
  return { size: "", warna: "", qty: "" };
}

export function newBahanItem() {
  return { nama_bahan: "", kode_bahan: "", satuan: "yard", jumlah: "" };
}

export function potonganSudahDiterima(card) {
  return card?.status === "ready_finishing" || card?.status === "done";
}

export function pisahPotonganCmt(cards) {
  const bisaDikirim = [];
  const sudahDiterima = [];
  for (const c of cards ?? []) (potonganSudahDiterima(c) ? sudahDiterima : bisaDikirim).push(c);
  return { bisaDikirim, sudahDiterima };
}

// Gabungkan kartu buku potongan (jahit_cards) yang dipilih utk dikirim ke
// CMT per kode+size+warna — beberapa kartu (misal dari 2 batch berbeda)
// bisa punya kombinasi kode+size+warna yang sama, qty-nya dijumlah jadi
// satu baris cmt_jahit_kirim, semua card id-nya ditautkan ke baris itu.
export function groupCardsByKodeSizeWarna(cards) {
  const order = [];
  const byKey = {};
  for (const c of cards ?? []) {
    const key = `${c.kode_produk}__${c.size}__${c.warna}`;
    if (!byKey[key]) {
      byKey[key] = {
        kode_produk: c.kode_produk,
        nama_produk: c.nama_produk,
        size: c.size,
        warna: c.warna,
        qty: 0,
        cardIds: [],
      };
      order.push(key);
    }
    byKey[key].qty += Number(c.qty) || 0;
    byKey[key].cardIds.push(c.id);
  }
  return order.map((k) => byKey[k]);
}

// Status satu baris kirim CMT Jahit: 'dikirim' (masih di vendor) ->
// 'setor' (sudah balik, menunggu diserap Finishing) -> 'selesai' (sudah
// nambah stok via rekonsiliasi Finishing) | 'batal'.
// Satu kirim_no bisa punya baris dengan status campuran (misal diserap
// Finishing satu-satu per kode) — urutan prioritas: masih ada yang
// 'dikirim' > masih ada yang 'setor' > semua 'selesai' > semua 'batal'.
export function kirimGroupStatus(rows) {
  if (!rows?.length) return "dikirim";
  if (rows.every((r) => r.status === "batal")) return "batal";
  if (rows.some((r) => r.status === "dikirim")) return "dikirim";
  if (rows.some((r) => r.status === "setor")) return "setor";
  return "selesai";
}

export function statusLabel(status) {
  if (status === "setor") return "Sudah Setor — Menunggu Finishing";
  if (status === "selesai") return "Selesai";
  if (status === "batal") return "Dibatalkan";
  return "Dikirim ke Vendor";
}

export function groupKirimByNo(rows) {
  const order = [];
  const byNo = {};
  for (const r of rows ?? []) {
    if (!byNo[r.kirim_no]) {
      byNo[r.kirim_no] = {
        kirimNo: r.kirim_no,
        namaVendor: r.nama_vendor,
        tanggalKirim: r.tanggal_kirim,
        estimasiSelesai: r.estimasi_selesai,
        tanggalSetor: r.tanggal_setor,
        hargaUpah: r.harga_upah,
        rows: [],
      };
      order.push(r.kirim_no);
    }
    byNo[r.kirim_no].rows.push(r);
  }
  return order.map((no) => {
    const g = byNo[no];
    const payableRows = g.rows.filter((r) => r.status !== "batal");
    return {
      ...g,
      status: kirimGroupStatus(g.rows),
      totalQtyKirim: g.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
      totalQtySetor: g.rows.reduce((s, r) => s + (Number(r.qty_setor) || 0), 0),
      gajiCmtId: g.rows.find((r) => r.gaji_cmt_id)?.gaji_cmt_id ?? null,
      dibayarLangsung: payableRows.length > 0 && payableRows.every((r) => r.dibayar_langsung),
      dibayarLangsungJumlah:
        payableRows.find((r) => r.dibayar_langsung_jumlah != null)?.dibayar_langsung_jumlah ?? null,
      dibayarLangsungAt:
        payableRows.find((r) => r.dibayar_langsung_at)?.dibayar_langsung_at ?? null,
    };
  });
}

// Kasbon vendor (lihat cmt_kasbon) dikurangkan dari Perkiraan Total Modal
// SEBELUM dibayar -- admin: "ada info buat kasbon juga, jadi dikurangin
// tuh totalnya". kasbonOutstanding dipotong maksimal sebesar totalModal
// (tidak sampai minus) -- lihat tandaiCmtJahitDibayarLangsung di api.js
// utk logika potong aslinya (FIFO per kasbon row).
export function calcTotalBersihKirim(group, kasbonOutstanding = 0) {
  const totalModal = calcTotalUpahKirim(group);
  const kasbonDipakai = Math.min(totalModal, Math.max(0, kasbonOutstanding));
  return { totalModal, kasbonDipakai, totalBersih: totalModal - kasbonDipakai };
}

export function calcKasbonOutstandingByVendor(kasbonRows) {
  const out = {};
  for (const k of kasbonRows ?? []) {
    if (k.status === "lunas") continue;
    out[k.nama_vendor] = (out[k.nama_vendor] ?? 0) + (Number(k.sisa) || 0);
  }
  return out;
}

// Badge "Sudah Dibayar": lewat "Tandai Dibayar" langsung (Admin, di luar
// siklus gajian), ATAU lewat gaji_cmt yang gajian mingguannya SUDAH
// difinalisasi Finance -- sekadar masuk draft gajian minggu ini belum
// dianggap lunas (lihat diskusi fitur).
export function isKirimDibayar(group, finalizedGajiCmtIds) {
  if (group.dibayarLangsung) return true;
  if (group.gajiCmtId && finalizedGajiCmtIds?.has(group.gajiCmtId)) return true;
  return false;
}

// Pisahkan grup AKTIF (dikirim/setor -- masih butuh perhatian) dari
// RIWAYAT (selesai/batal -- sudah tuntas) supaya tidak campur jadi satu
// daftar panjang yang bikin bingung (lihat CmtJahitTab.jsx).
export function splitGroupsByStatus(groups) {
  const aktif = [];
  const riwayat = [];
  for (const g of groups ?? []) {
    if (g.status === "selesai" || g.status === "batal") riwayat.push(g);
    else aktif.push(g);
  }
  return { aktif, riwayat };
}

export function calcTotalUpahSetoranFull(items, hargaUpah) {
  const totalQty = (items ?? []).reduce((s, it) => s + (Number(it.qty) || 0), 0);
  return totalQty * (Number(hargaUpah) || 0);
}

// Perkiraan total modal yang harus dibayar ke vendor CMT Jahit utk satu
// kirim — admin: "buat juga perkiraan total modal yang harus dikeluarkan
// buat bayar cmt nya". Pakai qty_setor kalau baris itu sudah disetor
// (angka betulan yang balik), fallback ke qty kirim kalau belum (estimasi
// dari rencana kirim).
export function calcTotalUpahKirim(group) {
  const totalQty = (group?.rows ?? []).reduce((s, r) => s + (Number(r.qty_setor ?? r.qty) || 0), 0);
  return totalQty * (Number(group?.hargaUpah) || 0);
}

// Nama dokumen Surat Jalan CMT — dipakai sbg document.title saat modal
// dibuka, dan sbg nama file unduh/bagikan PDF. Berisi nama vendor CMT +
// SEMUA kode produk yang dibawa (bukan cuma kode pertama) supaya beberapa
// kirim ke vendor yang sama tidak perlu dibuka satu-satu buat dibedakan.
export function buildSuratJalanCmtName(namaVendor, kodeGroups) {
  const kodeList = (kodeGroups ?? [])
    .map((kg) => kg.kode)
    .filter(Boolean)
    .join(", ");
  const label = ["CMT", namaVendor].filter(Boolean).join(" ");
  const parts = [label, kodeList].filter(Boolean);
  return `${parts.join(" - ")} - Deera Indonesia`;
}

// Kelompokkan baris kirim CMT Jahit per kode produk utk tabel Surat Jalan
// (SuratJalanCmtModal) — satu kirim bisa berisi beberapa kode sekaligus.
export function groupRowsByKode(rows) {
  const order = [];
  const byKode = {};
  for (const r of rows ?? []) {
    if (!byKode[r.kode_produk]) {
      byKode[r.kode_produk] = {
        kode: r.kode_produk,
        namaProduk: r.nama_produk,
        rows: [],
        totalQty: 0,
      };
      order.push(r.kode_produk);
    }
    byKode[r.kode_produk].rows.push(r);
    byKode[r.kode_produk].totalQty += Number(r.qty) || 0;
  }
  return order.map((k) => byKode[k]);
}

export function buildInvoiceCmtName(namaVendor, kodeGroups) {
  return `Invoice ${buildSuratJalanCmtName(namaVendor, kodeGroups)}`;
}

export function buildInvoiceCmt(group, kasbonRows = [], { dibayar = false } = {}) {
  const hargaUpah = Number(group?.hargaUpah) || 0;
  const lines = (group?.rows ?? [])
    .filter((r) => r.status !== "batal")
    .map((r) => {
      const sudahSetor = r.qty_setor != null;
      const qty = Number(sudahSetor ? r.qty_setor : r.qty) || 0;
      return {
        id: r.id,
        kode_produk: r.kode_produk,
        nama_produk: r.nama_produk,
        size: r.size,
        warna: r.warna,
        qty,
        sudahSetor,
        subtotal: qty * hargaUpah,
      };
    });
  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const totalModal = totalQty * hargaUpah;

  const vendorKasbon = (kasbonRows ?? []).filter((k) => k.nama_vendor === group?.namaVendor);
  const sisaKasbonSekarang = vendorKasbon
    .filter((k) => k.status !== "lunas")
    .reduce((s, k) => s + (Number(k.sisa) || 0), 0);

  const kasbonDipakai = dibayar
    ? vendorKasbon
        .flatMap((k) => k.riwayat_potongan ?? [])
        .filter((p) => p.kirim_no === group?.kirimNo)
        .reduce((s, p) => s + (Number(p.jumlah) || 0), 0)
    : Math.min(totalModal, Math.max(0, sisaKasbonSekarang));

  return {
    lines,
    hargaUpah,
    totalQty,
    totalModal,
    kasbonDipakai,
    totalTransfer: totalModal - kasbonDipakai,
    sisaKasbonSetelah: dibayar
      ? sisaKasbonSekarang
      : Math.max(0, sisaKasbonSekarang - kasbonDipakai),
    adaPerkiraan: lines.some((l) => !l.sudahSetor),
    dibayar,
    tanggalBayar: dibayar ? (group?.dibayarLangsungAt ?? null) : null,
  };
}

function vendorKey(nama) {
  return (nama ?? "").trim().toLowerCase();
}

export function mergeCmtVendors(savedRows, names, upahRows = []) {
  const byKey = new Map();
  for (const v of savedRows ?? []) {
    const nama = v.nama?.trim();
    if (!nama) continue;
    byKey.set(vendorKey(nama), { nama, lokasi: v.lokasi || null });
  }
  for (const n of names ?? []) {
    const nama = n?.trim();
    if (!nama || byKey.has(vendorKey(nama))) continue;
    byKey.set(vendorKey(nama), { nama, lokasi: null });
  }
  const upahByKey = latestUpahByVendor(upahRows);
  return [...byKey.values()]
    .map((v) => ({ ...v, upahTerakhir: upahByKey.get(vendorKey(v.nama)) ?? null }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

export function latestUpahByVendor(rows) {
  const latest = new Map();
  for (const r of rows ?? []) {
    const upah = Number(r.harga_upah) || 0;
    const key = vendorKey(r.nama_vendor);
    if (!key || upah <= 0) continue;
    const prev = latest.get(key);
    if (!prev || (r.created_at ?? "") > prev.at) latest.set(key, { upah, at: r.created_at ?? "" });
  }
  return new Map([...latest].map(([k, v]) => [k, v.upah]));
}

export function findCmtVendor(vendors, nama) {
  const key = vendorKey(nama);
  if (!key) return null;
  return (vendors ?? []).find((v) => vendorKey(v.nama) === key) ?? null;
}

export function nextUpahDariVendor(state, vendor) {
  const upah = vendor?.upahTerakhir;
  if (upah && (state.hargaUpah === "" || state.otomatis)) {
    return { hargaUpah: String(upah), otomatis: true };
  }
  if (!upah && state.otomatis) return { hargaUpah: "", otomatis: false };
  return state;
}

function fmtTanggalPanjang(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

export function buildSuratJalanCmtSpec(group) {
  const kodeGroups = groupRowsByKode(group.rows);
  const rows = [];
  for (const kg of kodeGroups) {
    rows.push({ group: kg.kode, right: `${kg.totalQty} pcs` });
    for (const r of kg.rows) {
      rows.push({
        cells: {
          size: `    ${String(r.size ?? "").toUpperCase()}`,
          warna: r.warna && r.warna !== "_" ? String(r.warna).toUpperCase() : "—",
          qty: String(Number(r.qty) || 0),
        },
      });
    }
  }
  const totalQty = kodeGroups.reduce((s, kg) => s + kg.totalQty, 0);
  const catatan = group.rows?.[0]?.catatan;
  return {
    no: group.kirimNo,
    subtitle: `Potongan ke CMT · ${group.kirimNo}`,
    boxes: [
      { title: "VENDOR (PENERIMA)", lines: [group.namaVendor || "-"] },
      {
        title: "TANGGAL KIRIM",
        lines: [
          fmtTanggalPanjang(group.tanggalKirim),
          group.estimasiSelesai ? `Estimasi selesai: ${fmtTanggalPanjang(group.estimasiSelesai)}` : null,
        ],
      },
    ],
    note: catatan ? { title: "KETERANGAN", text: catatan } : null,
    columns: [
      { key: "size", label: "KODE / UKURAN", w: 90, totalLabel: true },
      { key: "warna", label: "WARNA", w: 60, style: "muted" },
      { key: "qty", label: "JUMLAH", w: 30, align: "right", style: "bold" },
    ],
    qtyKey: "qty",
    rows,
    total: { label: "TOTAL", value: `${totalQty} pcs` },
    signatures: [
      { title: "Pengirim", name: "DEERA INDONESIA" },
      { title: "Penerima", name: String(group.namaVendor ?? "").toUpperCase() },
    ],
    totalQty,
  };
}
