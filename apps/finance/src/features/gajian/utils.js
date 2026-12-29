import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { fmtRp as fmtRpLocal, fmtTanggal } from "../../shared/lib/format";

export const TABS = [
  "Potong",
  "Jahit",
  "Finishing",
  "QC",
  "Kreatif",
  "CMT",
  "Tambahan",
  "Ringkasan",
];

export const JAHIT_MARKS = [20000, 23000, 25000, 30000, 35000];

export const newKartu = () => ({ kode: "", warna: "", ukuran: "", jumlah: "", upah: 20000 });
export const newPermak = () => ({ keterangan: "", jumlah: "", upah: "" });

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export function isBlankKartu(it) {
  return !it.kode && !it._o?.kode && !it.jumlah && !it._o?.jumlah;
}

export function parseJahitQr(text) {
  const match = String(text ?? "").match(UUID_RE);
  return match ? match[0] : null;
}
export const newProduk = () => ({
  kode_produk: "",
  nama_produk: "",
  jumlah: "",
  kancing_per_pcs: "",
  pakai_lubang: false,
  lubang_per_pcs: "",
});

export function calcUpahPotong(
  { jumlah_pola = 0, jumlah_sampel = 0, qty_potongan = 0, tarif_potongan = 4000 },
  cfg,
) {
  return (
    jumlah_pola * cfg.tarif_pola + jumlah_sampel * cfg.tarif_sampel + qty_potongan * tarif_potongan
  );
}

export function calcFinishingPerPcs(cfg) {
  return (
    (cfg.tarif_gosok || 0) +
    (cfg.tarif_lipat || 0) +
    (cfg.tarif_buang_benang || 0) +
    (cfg.tarif_pasang_pin || 0) +
    (cfg.tarif_hangtag || 0) +
    (cfg.tarif_seri || 0)
  );
}

export function calcUpahFinishing(items = [], cfg) {
  const tarifPcs = calcFinishingPerPcs(cfg);
  return items.reduce(
    (sum, item) =>
      sum +
      (Number(item.jumlah) || 0) * tarifPcs +
      (Number(item.kancing_qty) || 0) * cfg.tarif_kancing +
      (Number(item.lubang_qty) || 0) * (cfg.tarif_lubang || 0),
    0,
  );
}

export function calcKancingQty(jumlah, kancingPerPcs) {
  return (Number(jumlah) || 0) * (Number(kancingPerPcs) || 0);
}

export function deriveKancingPerPcs(oldItem) {
  if (!oldItem) return 0;
  if (
    oldItem.kancing_per_pcs !== undefined &&
    oldItem.kancing_per_pcs !== null &&
    oldItem.kancing_per_pcs !== ""
  ) {
    return Number(oldItem.kancing_per_pcs) || 0;
  }
  const oldJumlah = Number(oldItem.jumlah) || 0;
  const oldKancing = Number(oldItem.kancing_qty) || 0;
  return oldJumlah > 0 ? oldKancing / oldJumlah : 0;
}

export function calcLubangQty(jumlah, lubangPerPcs, pakaiLubang) {
  if (!pakaiLubang) return 0;
  return (Number(jumlah) || 0) * (Number(lubangPerPcs) || 0);
}

export function summarizeFinishingItems(items = [], cfg) {
  const tarifPcs = calcFinishingPerPcs(cfg);
  let totalFinishingBiaya = 0;
  let totalKancingQty = 0;
  let totalLubangQty = 0;
  for (const item of items) {
    totalFinishingBiaya += (Number(item.jumlah) || 0) * tarifPcs;
    totalKancingQty += Number(item.kancing_qty) || 0;
    totalLubangQty += Number(item.lubang_qty) || 0;
  }
  const totalKancingBiaya = totalKancingQty * (cfg.tarif_kancing || 0);
  const totalLubangBiaya = totalLubangQty * (cfg.tarif_lubang || 0);
  return {
    totalFinishingBiaya,
    totalKancingQty,
    totalKancingBiaya,
    totalLubangQty,
    totalLubangBiaya,
    grandTotal: calcUpahFinishing(items, cfg),
  };
}

export function sumFinishingItemsJumlah(items = []) {
  return items.reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
}

export function sumCmtJumlahTerima(rows = []) {
  return (rows ?? []).reduce((s, r) => s + (Number(r.jumlah_terima ?? r.jumlah_kirim) || 0), 0);
}

export function autoSelectIfSingle(options = []) {
  const valid = (options ?? []).filter(Boolean);
  return valid.length === 1 ? valid[0] : "";
}

export function calcUpahKreatif({ jumlah_video = 0, jumlah_foto = 0, jumlah_logo = 0 }, cfg) {
  return (
    jumlah_video * cfg.tarif_video + jumlah_foto * cfg.tarif_foto + jumlah_logo * cfg.tarif_logo
  );
}

export function calcUpahJahit({ kartu_items, permak_items } = {}) {
  return [...(kartu_items ?? []), ...(permak_items ?? [])].reduce(
    (sum, it) => sum + (Number(it.jumlah) || 0) * (Number(it.upah) || 0),
    0,
  );
}

// total_upah menyimpan upah sistem + tambahan manual jadi satu (lihat DECISIONS.md §13).
export function calcSavedManual(saved, savedSistem) {
  return saved?.id ? (Number(saved.total_upah) || 0) - savedSistem : 0;
}

export function resolveManual(typed, savedManual) {
  return typed !== "" ? Number(typed) || 0 : savedManual;
}

export function rincianPotong(r, cfg) {
  const out = [];
  const jp = Number(r.jumlah_pola) || 0;
  const js = Number(r.jumlah_sampel) || 0;
  const qp = Number(r.qty_potongan) || 0;
  const tp = Number(r.tarif_potongan) || 0;
  if (jp > 0)
    out.push({ label: `${jp} pola × ${fmtRpLocal(cfg.tarif_pola)}`, sub: jp * cfg.tarif_pola });
  if (js > 0)
    out.push({
      label: `${js} sampel × ${fmtRpLocal(cfg.tarif_sampel)}`,
      sub: js * cfg.tarif_sampel,
    });
  if (qp > 0) out.push({ label: `${qp} pcs potong × ${fmtRpLocal(tp)}`, sub: qp * tp });
  const manual =
    (Number(r.total_upah) || 0) - (jp * cfg.tarif_pola + js * cfg.tarif_sampel + qp * tp);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianJahit(r) {
  const out = [];
  for (const it of r.kartu_items ?? []) {
    const jml = Number(it.jumlah) || 0;
    const upah = Number(it.upah) || 0;
    if (jml <= 0) continue;
    const ket = [it.kode, it.ukuran, it.warna].filter(Boolean).join(" · ");
    out.push({
      label: `${jml} pcs${ket ? ` (${ket})` : ""} × ${fmtRpLocal(upah)}`,
      sub: jml * upah,
    });
  }
  for (const it of r.permak_items ?? []) {
    const jml = Number(it.jumlah) || 0;
    const upah = Number(it.upah) || 0;
    if (jml <= 0) continue;
    out.push({
      label: `Permak${it.keterangan ? ` ${it.keterangan}` : ""} ${jml} × ${fmtRpLocal(upah)}`,
      sub: jml * upah,
    });
  }
  return out;
}

export function rincianKreatif(r, cfg) {
  const out = [];
  const v = Number(r.jumlah_video) || 0;
  const f = Number(r.jumlah_foto) || 0;
  const l = Number(r.jumlah_logo) || 0;
  if (v > 0)
    out.push({ label: `${v} video × ${fmtRpLocal(cfg.tarif_video)}`, sub: v * cfg.tarif_video });
  if (f > 0)
    out.push({ label: `${f} foto seri × ${fmtRpLocal(cfg.tarif_foto)}`, sub: f * cfg.tarif_foto });
  if (l > 0)
    out.push({ label: `${l} logo × ${fmtRpLocal(cfg.tarif_logo)}`, sub: l * cfg.tarif_logo });
  const manual =
    (Number(r.total_upah) || 0) - (v * cfg.tarif_video + f * cfg.tarif_foto + l * cfg.tarif_logo);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianQC(r, cfg) {
  const out = [];
  const pcs = Number(r.jumlah_pcs) || 0;
  if (pcs > 0)
    out.push({ label: `${pcs} pcs QC × ${fmtRpLocal(cfg.tarif_qc)}`, sub: pcs * cfg.tarif_qc });
  const manual = (Number(r.total_upah) || 0) - pcs * cfg.tarif_qc;
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianFinishing(r, cfg) {
  const out = [];
  for (const it of r.items ?? []) {
    const jumlah = Number(it.jumlah) || 0;
    if (jumlah <= 0) continue;
    const sub = calcUpahFinishing([it], cfg);
    out.push({
      label: `${jumlah} pcs finishing${it.nama_produk ? ` (${it.nama_produk})` : ""}`,
      sub,
    });
  }
  const manual = (Number(r.total_upah) || 0) - calcUpahFinishing(r.items ?? [], cfg);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

// Urutan grup tim di "Rincian Per Karyawan" (lihat DECISIONS.md §9).
const TIM_URUTAN = ["potong", "jahit", "finishing", "qc"];

export function buildPerKaryawanMap({
  potong = [],
  jahit = [],
  qc = [],
  kreatif = [],
  finishing = [],
  cfg,
}) {
  const map = {};
  const add = (r, lines) => {
    const nama = r.karyawan?.nama ?? "—";
    if (!map[nama]) map[nama] = { ...r.karyawan, total: 0, rincian: [] };
    map[nama].total += r.total_upah || 0;
    map[nama].rincian.push(...lines);
  };
  for (const r of potong) add(r, rincianPotong(r, cfg));
  for (const r of jahit) add(r, rincianJahit(r));
  for (const r of qc) add(r, rincianQC(r, cfg));
  for (const r of kreatif) add(r, rincianKreatif(r, cfg));
  for (const r of finishing) add(r, rincianFinishing(r, cfg));
  return Object.entries(map).sort((a, b) => {
    const oa = TIM_URUTAN.includes(a[1].tim) ? TIM_URUTAN.indexOf(a[1].tim) : TIM_URUTAN.length;
    const ob = TIM_URUTAN.includes(b[1].tim) ? TIM_URUTAN.indexOf(b[1].tim) : TIM_URUTAN.length;
    if (oa !== ob) return oa - ob;
    return b[1].total - a[1].total;
  });
}

// Beli Gas -> karyawan Finishing periode ini; Persiapan ATK -> karyawan QC dgn total terbesar
// periode ini (lihat DECISIONS.md §9). Tidak mengubah perKaryawan kalau tim-nya tidak ada.
export function attachGasAtkToPerKaryawan(perKaryawan, { beliGas = 0, atk = 0 } = {}) {
  if (!beliGas && !atk) return perKaryawan;
  const list = perKaryawan.map(([nama, data]) => [nama, { ...data, rincian: [...data.rincian] }]);

  if (beliGas > 0) {
    const entry = list.find(([, d]) => d.tim === "finishing");
    if (entry) {
      entry[1].total += beliGas;
      entry[1].rincian.push({ label: BELI_GAS_LABEL, sub: beliGas });
    }
  }
  if (atk > 0) {
    const qcEntries = list.filter(([, d]) => d.tim === "qc");
    if (qcEntries.length > 0) {
      const target = qcEntries.reduce((max, cur) => (cur[1].total > max[1].total ? cur : max));
      target[1].total += atk;
      target[1].rincian.push({ label: PERSIAPAN_ATK_LABEL, sub: atk });
    }
  }
  return list;
}

export function sumTambahan(tambahan = []) {
  return tambahan.reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
}

export function sumKasbonDeduction(kasbon = [], kasbonDeds = {}) {
  return kasbon.reduce((s, kb) => s + Math.min(Number(kasbonDeds[kb.id]) || 0, kb.sisa), 0);
}

export function buildKasbonDeductionsPayload(kasbon = [], kasbonDeds = {}) {
  return kasbon
    .filter((kb) => Number(kasbonDeds[kb.id]) > 0)
    .map((kb) => ({
      kasbon_id: kb.id,
      karyawan_id: kb.karyawan_id,
      nama: kb.karyawan?.nama ?? "",
      jumlah: Math.min(Number(kasbonDeds[kb.id]) || 0, kb.sisa),
    }));
}

export function cleanTambahan(tambahan = []) {
  return tambahan.filter((it) => it.label || it.jumlah);
}

export const BELI_GAS_LABEL = "Beli Gas";
export const BELI_GAS_AMOUNT = 100000;
export const PERSIAPAN_ATK_LABEL = "Persiapan ATK";

export function findTambahanByLabel(tambahan = [], label) {
  return tambahan.find((t) => t.label === label) ?? null;
}

export function otherTambahan(tambahan = []) {
  return tambahan.filter((t) => t.label !== BELI_GAS_LABEL && t.label !== PERSIAPAN_ATK_LABEL);
}

export function buildTambahanPayload({ otherItems = [], beliGasEnabled = false, atkJumlah = 0 }) {
  const out = [...otherItems];
  if (beliGasEnabled) out.push({ label: BELI_GAS_LABEL, jumlah: BELI_GAS_AMOUNT });
  const atk = Number(atkJumlah) || 0;
  if (atk > 0) out.push({ label: PERSIAPAN_ATK_LABEL, jumlah: atk });
  return out;
}

export function pettycashTerpakaiFromSaldo(saldo) {
  const s = Number(saldo) || 0;
  return s < 0 ? -s : 0;
}

export function calcTotalRequest({
  totalGaji = 0,
  pettycash = 0,
  tambahan = [],
  kasbon = [],
  kasbonDeds = {},
}) {
  return (
    totalGaji +
    (Number(pettycash) || 0) +
    sumTambahan(tambahan) -
    sumKasbonDeduction(kasbon, kasbonDeds)
  );
}

export function buildRequestBreakdown(g = {}) {
  const gaji = Number(g.total_gaji) || 0;
  const pettycash = Number(g.pettycash) || 0;
  const tambahan = sumTambahan(g.tambahan ?? []);
  const kasbon = (g.kasbon_deductions ?? []).reduce((s, k) => s + (Number(k.jumlah) || 0), 0);
  const request = Number(g.total_request) || 0;
  const parts = [
    { key: "pettycash", label: "Petty Cash", sign: "+", value: pettycash },
    { key: "tambahan", label: "Tambahan", sign: "+", value: tambahan },
    { key: "kasbon", label: "Potongan Kasbon", sign: "−", value: kasbon },
  ].filter((p) => p.value > 0);
  return { gaji, pettycash, tambahan, kasbon, request, parts, selisih: request - gaji };
}

export function generateWAText({
  gajian,
  totals,
  perKaryawan,
  tambahan,
  pettycash,
  kasbonDeds,
  totalRequest,
}) {
  const fmtRp = fmtRpLocal;
  const isFinal = gajian.status === "final";
  const totalGaji = isFinal ? (gajian.total_gaji ?? 0) : (totals?.gaji ?? 0);
  const pc = isFinal ? (gajian.pettycash ?? 0) : Number(pettycash) || 0;
  const tambs = ((isFinal ? gajian.tambahan : tambahan) ?? []).filter((t) => Number(t.jumlah) > 0);
  const kasbs = ((isFinal ? gajian.kasbon_deductions : kasbonDeds) ?? []).filter(
    (k) => Number(k.jumlah) > 0,
  );
  const treq = isFinal ? (gajian.total_request ?? 0) : totalRequest;
  const dedByNama = {};
  for (const k of kasbs) {
    const nama = k.nama || "—";
    dedByNama[nama] = (dedByNama[nama] ?? 0) + (Number(k.jumlah) || 0);
  }

  const sep = "━━━━━━━━━━━━━━━━━━━━━";
  const pad = (s, n) => s + " ".repeat(Math.max(0, n - s.length));

  const timRows = [
    ["Tim Potong", isFinal ? gajian.total_potong : totals?.potong],
    ["Tim Jahit", isFinal ? gajian.total_jahit : totals?.jahit],
    ["Tim Finishing", isFinal ? gajian.total_finishing : totals?.finishing],
    ["Tim QC", isFinal ? gajian.total_qa : totals?.qa],
    ["Tim Kreatif", isFinal ? gajian.total_kreatif : totals?.kreatif],
    ["CMT Luar", isFinal ? gajian.total_cmt : totals?.cmt],
  ].filter(([, v]) => (v ?? 0) > 0);

  let lines = [];
  lines.push(`*🧾 GAJIAN DEERA*`);
  lines.push(`${fmtTanggal(gajian.tanggal_sabtu)}`);
  if (isFinal) lines.push(`✅ _Final_`);
  lines.push("");
  lines.push(sep);
  lines.push(`*RINCIAN PER TIM*`);
  for (const [label, val] of timRows) {
    lines.push(`${pad(label, 13)}: ${fmtRp(val ?? 0)}`);
  }
  lines.push(sep);
  lines.push(`*${pad("Total Gaji", 13)}: ${fmtRp(totalGaji)}*`);
  lines.push("");

  const hasTambahan = pc > 0 || tambs.length > 0 || kasbs.length > 0;
  if (hasTambahan) {
    lines.push(sep);
    lines.push(`*TAMBAHAN & POTONGAN*`);
    if (pc > 0) lines.push(`+ ${pad("Pettycash", 12)}: ${fmtRp(pc)}`);
    for (const t of tambs) lines.push(`+ ${pad(t.label || "Tambahan", 12)}: ${fmtRp(t.jumlah)}`);
    for (const k of kasbs)
      lines.push(`− ${pad("Kasbon " + (k.nama || ""), 12)}: −${fmtRp(k.jumlah)}`);
    lines.push(sep);
    lines.push(`*${pad("Total Mingguan", 13)}: ${fmtRp(treq)}*`);
    lines.push("");
  }

  if (perKaryawan.length > 0) {
    lines.push(sep);
    lines.push(`*TRANSFER PER KARYAWAN*`);
    for (const [nama, data] of perKaryawan) {
      const potongan = dedByNama[nama] ?? 0;
      const transfer = Math.max(data.total - potongan, 0);
      lines.push(`\n👤 *${nama}*`);
      if (data.nama_bank || data.no_rekening) {
        lines.push(`   ${[data.nama_bank, data.no_rekening].filter(Boolean).join(" · ")}`);
      }
      if (potongan > 0) {
        lines.push(`   ${fmtRp(data.total)} − Kasbon ${fmtRp(potongan)}`);
      }
      lines.push(`   *${fmtRp(transfer)}*`);
    }
    lines.push("");
  }

  lines.push(`_Deera Indonesia_`);
  return lines.join("\n");
}

export function stokTotalFor(stokRows, size, warna) {
  const row = (stokRows ?? []).find((r) => r.size === size && r.warna === warna);
  if (!row) return 0;
  return (
    (Number(row.gudang) || 0) +
    (Number(row.cideng) || 0) +
    (Number(row.tegalgubug) || 0) +
    (Number(row.ngorder) || 0)
  );
}

export function soldQtyFor(soldRows, size, warna) {
  return (soldRows ?? []).find((r) => r.size === size && r.warna === warna)?.qty ?? 0;
}

export function soldRowsForKode(soldMap, kode) {
  const rows = [];
  for (const [size, warnas] of Object.entries(soldMap?.[kode] ?? {})) {
    for (const [warna, qty] of Object.entries(warnas ?? {})) {
      rows.push({ size, warna, qty: Math.max(0, Number(qty) || 0) });
    }
  }
  return rows;
}

export function buildReconciliationRow({
  kode,
  size,
  warna,
  qtyKartu,
  cardId = null,
  cmtKirimId = null,
  qtyKartuPlaceholder = 0,
  soldRows,
  stokRows,
}) {
  const stokSaatIni = stokTotalFor(stokRows, size, warna);
  const terjualSaatIni = soldQtyFor(soldRows, size, warna);
  const qtyKartuNum = Number(qtyKartu) || 0;
  const qtyDitambahkan = Math.max(0, qtyKartuNum - stokSaatIni - terjualSaatIni);
  return {
    kode,
    size,
    warna,
    qtyKartu: qtyKartuNum,
    cardId,
    cmtKirimId,
    qtyKartuPlaceholder,
    stokSaatIni,
    terjualSaatIni,
    qtyDitambahkan,
  };
}

export function recalcReconciliationRow(row, soldRows, stokRows) {
  return buildReconciliationRow({ ...row, soldRows, stokRows });
}

export function newManualReconciliationRow(kode, { size = "", warna = "", placeholder = 0 } = {}) {
  return {
    kode,
    size,
    warna,
    qtyKartu: "",
    qtyKartuPlaceholder: placeholder,
    cardId: null,
    stokSaatIni: 0,
    terjualSaatIni: 0,
    qtyDitambahkan: 0,
  };
}

export function buildManualRowsFromLog(kode, logRows = []) {
  const seen = new Set();
  const rows = [];
  for (const log of logRows) {
    const key = `${log.size}__${log.warna}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(
      newManualReconciliationRow(kode, {
        size: log.size,
        warna: log.warna,
        placeholder: log.qty_kartu ?? 0,
      }),
    );
  }
  return rows;
}

export function pickPendingCards(cards = [], jumlah = 0) {
  const pending = cards.filter((c) => !(c.stok_masuk_log ?? []).length);
  const batches = [];
  for (const c of pending) {
    let b = batches.find((x) => x.id === c.batch_id);
    if (!b) {
      b = { id: c.batch_id, latest: c.created_at ?? "", cards: [] };
      batches.push(b);
    }
    b.cards.push(c);
    if ((c.created_at ?? "") > b.latest) b.latest = c.created_at;
  }
  if (batches.length === 0) return [];
  batches.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0));
  const target = Number(jumlah) || 0;
  let sum = 0;
  const picked = [];
  for (const b of batches) {
    picked.push(...b.cards);
    sum += b.cards.reduce((s, c) => s + (Number(c.qty) || 0), 0);
    if (sum === target) return picked;
    if (sum > target) break;
  }
  return batches[0].cards;
}

// Setoran CMT Jahit-saja (cmt_jahit_kirim, status='setor') — paralel ke
// pickPendingCards tapi dikelompokkan per kirim_no (bukan batch_id) dan
// qty-nya dari qty_setor (bukan qty kirim). Query pemanggil sudah
// memfilter status='setor' jadi tidak perlu filter stok_masuk_log lagi.
export function pickPendingCmtKirim(rows = [], jumlah = 0) {
  const batches = [];
  for (const r of rows) {
    let b = batches.find((x) => x.id === r.kirim_no);
    if (!b) {
      b = { id: r.kirim_no, latest: r.created_at ?? "", rows: [] };
      batches.push(b);
    }
    b.rows.push(r);
    if ((r.created_at ?? "") > b.latest) b.latest = r.created_at;
  }
  if (batches.length === 0) return [];
  batches.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0));
  const target = Number(jumlah) || 0;
  let sum = 0;
  const picked = [];
  for (const b of batches) {
    picked.push(...b.rows);
    sum += b.rows.reduce((s, r) => s + (Number(r.qty_setor) || 0), 0);
    if (sum === target) return picked;
    if (sum > target) break;
  }
  return batches[0].rows;
}

function normalizeJahitUnit(c) {
  return {
    id: c.id,
    qty: Number(c.qty) || 0,
    size: c.size,
    warna: c.warna,
    cardId: c.id,
    cmtKirimId: null,
  };
}

function normalizeCmtUnit(r) {
  return {
    id: r.id,
    qty: Number(r.qty_setor ?? r.qty) || 0,
    size: r.size,
    warna: r.warna,
    cardId: null,
    cmtKirimId: r.id,
  };
}

// Admin: "dihitungnya dengan cara otomatis ... karena ada otomatisnya" —
// setoran CMT Jahit-saja (cmt_jahit_kirim) dipakai sebagai acuan breakdown
// Finishing SAMA seperti jahit_cards, TANPA numpang ke tabel itu. Prioritas:
// kartu Jahit internal dulu kalau ada yang pending (perilaku lama, utuh);
// CMT dipakai HANYA kalau tidak ada kartu Jahit pending sama sekali utk
// kode ini (kasus campuran kartu+CMT utk kode yang sama tetap jatuh ke
// kartu Jahit — tetap aman, cuma mismatch & perlu koreksi manual seperti
// kasus mismatch lain).
export function buildPendingUnits(jahitCardRows, cmtRows, jumlah) {
  const jahitPicked = pickPendingCards(jahitCardRows ?? [], jumlah);
  if (jahitPicked.length > 0) {
    return jahitPicked.map(normalizeJahitUnit);
  }
  return pickPendingCmtKirim(cmtRows ?? [], jumlah).map(normalizeCmtUnit);
}

// Seksi "Setoran CMT belum tergaji" di TabCmt — group per vendor+harga
// upah supaya satu klik "Tambahkan ke Gajian Minggu Ini" bisa jadi satu
// baris gaji_cmt per kombinasi itu (vendor beda / harga beda = baris
// terpisah, konsisten dgn gaji_cmt yang satu baris = satu kesepakatan).
export function groupPendingCmtByVendor(jahitRows = [], fullRows = []) {
  const byKey = {};
  const keyOf = (namaVendor, hargaUpah) => `${namaVendor}__${hargaUpah}`;
  const ensure = (namaVendor, hargaUpah) => {
    const key = keyOf(namaVendor, hargaUpah);
    if (!byKey[key]) {
      byKey[key] = {
        namaVendor,
        hargaUpah: Number(hargaUpah) || 0,
        jahitIds: [],
        fullIds: [],
        jumlahKirim: 0,
        jumlahTerima: 0,
      };
    }
    return byKey[key];
  };

  for (const r of jahitRows) {
    const g = ensure(r.nama_vendor, r.harga_upah);
    g.jahitIds.push(r.id);
    g.jumlahKirim += Number(r.qty) || 0;
    g.jumlahTerima += Number(r.qty_setor ?? r.qty) || 0;
  }
  for (const r of fullRows) {
    const g = ensure(r.nama_vendor, r.harga_upah);
    g.fullIds.push(r.id);
    const qty = (r.items ?? []).reduce((s, it) => s + (Number(it.qty) || 0), 0);
    g.jumlahKirim += qty;
    g.jumlahTerima += qty;
  }

  return Object.values(byKey).map((g) => ({ ...g, totalUpah: g.jumlahTerima * g.hargaUpah }));
}

export function resolveSizeOptions(produk) {
  const own = (produk?.variants ?? []).map((v) => v.size).filter(Boolean);
  return own.length ? own : SIZE_PRESETS.map((s) => s.size);
}

export function resolveWarnaOptions(produk) {
  return produk?.warna?.length ? produk.warna : ["_"];
}

// BUG FIX (November 2026, laporan admin: "kalau produk warnanya diedit,
// warna di rekonsiliasi jadi banyak") -- kartu Jahit (jahit_cards) & setoran
// CMT (cmt_jahit_kirim) menyimpan size/warna sbg "foto" saat kartu dibuat
// (saat potong kain); kalau warna produk diedit SETELAHNYA (rename atau
// dihapus/diganti total), kartu lama tidak ikut terupdate. Baris yang
// size/warna-nya sudah tidak ada di daftar produk SEKARANG wajib ditandai
// & dikoreksi admin dulu -- jangan sampai dikirim apa adanya ke
// increment_stok_gudang(), krn itu bikin baris stok_warna BARU (bukan
// nambah ke yang sudah ada) alih-alih mengenali warnanya sudah berubah.
export function isReconciliationRowValid(row, produk) {
  if (!row.size || !row.warna) return true;
  return (
    resolveSizeOptions(produk).includes(row.size) && resolveWarnaOptions(produk).includes(row.warna)
  );
}

export function buildKodeReconciliation({ item, cards, soldRows, stokRows, logRows = [] }) {
  const cardsSum = (cards ?? []).reduce((s, c) => s + (Number(c.qty) || 0), 0);
  const mismatch = (cards ?? []).length === 0 || cardsSum !== Number(item.jumlah);
  const rows =
    (cards ?? []).length > 0
      ? cards.map((c) =>
          buildReconciliationRow({
            kode: item.kode_produk,
            size: c.size,
            warna: c.warna,
            qtyKartu: c.qty,
            cardId: "cardId" in c ? c.cardId : c.id,
            cmtKirimId: c.cmtKirimId ?? null,
            soldRows,
            stokRows,
          }),
        )
      : buildManualRowsFromLog(item.kode_produk, logRows);
  return {
    kode: item.kode_produk,
    nama: item.nama_produk,
    jumlahFinance: Number(item.jumlah) || 0,
    cardsSum,
    mismatch,
    rows,
    soldRows: soldRows ?? [],
    stokRows: stokRows ?? [],
  };
}

export function buildJahitContributionsByKode(jahitRows = []) {
  const byKode = {};
  for (const row of jahitRows) {
    const karyawanId = row.karyawan_id;
    const karyawanNama = row.karyawan?.nama ?? "—";
    const perKode = {};
    for (const item of row.kartu_items ?? []) {
      const kode = item.kode;
      const qty = Number(item.jumlah) || 0;
      if (!kode || qty <= 0) continue;
      perKode[kode] = (perKode[kode] ?? 0) + qty;
    }
    for (const [kode, qty] of Object.entries(perKode)) {
      if (!byKode[kode]) byKode[kode] = [];
      byKode[kode].push({ karyawanId, karyawanNama, qty });
    }
  }
  return byKode;
}

export function buildJahitCardSync({ contributions = [], cards = [] }) {
  const updates = [];
  let ci = 0;
  let remaining = contributions[0]?.qty ?? 0;
  for (const card of cards) {
    while (ci < contributions.length && remaining <= 0) {
      ci++;
      remaining = contributions[ci]?.qty ?? 0;
    }
    if (ci >= contributions.length) break;
    const k = contributions[ci];
    updates.push({ cardId: card.id, karyawanId: k.karyawanId, karyawanNama: k.karyawanNama });
    remaining -= Number(card.qty) || 0;
  }
  return updates;
}
