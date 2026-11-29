import { SIZE_PRESETS } from "@deera/shared/lib/constants";

// Ngorder = stok tersendiri (dibawa keliling toko), BUKAN "dipinjam" dari
// Gudang — diisi langsung sama seperti Gudang, TIDAK ada auto-ambil dari
// lokasi lain. Tetap bisa juga diisi lewat Transfer (dari/ke lokasi mana
// pun) kalau mau tercatat sebagai perpindahan formal.
export const LOCS = [
  { key: "gudang", label: "Gudang" },
  { key: "cideng", label: "Cideng" },
  { key: "tegalgubug", label: "TegalGubug" },
  { key: "ngorder", label: "Ngorder" },
];

export const ALL_LOC = { key: "semua", label: "Semua" };
export const LOC_TABS = [...LOCS, ALL_LOC];
export const locLabelOf = (key) => LOC_TABS.find((l) => l.key === key)?.label ?? key;

export const SIZE_ORDER = SIZE_PRESETS.reduce((acc, p, i) => ({ ...acc, [p.size]: i }), {});

export function sortRows(rows) {
  return [...rows].sort((a, b) => {
    const sd = (SIZE_ORDER[a.size] ?? 99) - (SIZE_ORDER[b.size] ?? 99);
    if (sd !== 0) return sd;
    return (a.warna ?? "").localeCompare(b.warna ?? "");
  });
}

export function kodeNum(kode) {
  const m = (kode ?? "").match(/^D-(\d+)-/);
  return m ? parseInt(m[1], 10) : 0;
}

export function sortProductsTerbaru(products) {
  const byNama = (a, b) => (a.nama ?? "").localeCompare(b.nama ?? "", "id", { sensitivity: "base" });
  const byTanggal = (a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "");
  return [...products].sort((a, b) => {
    const d = -byTanggal(a, b);
    return d !== 0 ? d : byNama(a, b);
  });
}

export function dikerjakanKey(kode, size) {
  return `${kode}|${size}`;
}

export const SIZE_COLORS = {
  Midi: "text-cyan-500 dark:text-cyan-400",
  "Midi Jumbo": "text-indigo-500 dark:text-indigo-400",
  Gamis: "text-emerald-500 dark:text-emerald-400",
  "Gamis Jumbo": "text-orange-500 dark:text-orange-400",
  "Super Jumbo": "text-fuchsia-500 dark:text-fuchsia-400",
};


const SYNTHETIC_STOK_PREFIX = "new__";

export function syntheticStokId(kode, size, warna) {
  return `${SYNTHETIC_STOK_PREFIX}${kode}__${size}__${warna}`;
}

export function isSyntheticStokId(id) {
  return typeof id === "string" && id.startsWith(SYNTHETIC_STOK_PREFIX);
}

export function parseSyntheticStokId(id) {
  if (!isSyntheticStokId(id)) return null;
  const [, kode, size, warna] = id.split("__");
  return { kode, size, warna };
}

export function fillMissingStokRows(product, existingRows) {
  const sizes = (product?.variants ?? []).map((v) => v.size).filter(Boolean);
  if (sizes.length === 0) return existingRows;
  const warnaList = product.warna?.length ? product.warna : ["_"];
  const have = new Set(existingRows.map((r) => `${r.size}__${r.warna}`));
  const placeholders = [];
  for (const size of sizes) {
    for (const warna of warnaList) {
      const key = `${size}__${warna}`;
      if (have.has(key)) continue;
      placeholders.push({
        id: syntheticStokId(product.kode, size, warna),
        kode: product.kode,
        size,
        warna,
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
      });
    }
  }
  return placeholders.length ? [...existingRows, ...placeholders] : existingRows;
}


export const NO_WARNA = "_";

export function pendingPlaceholderRow(kode, size) {
  return {
    id: syntheticStokId(kode, size, NO_WARNA),
    kode,
    size,
    warna: NO_WARNA,
    gudang: 0,
    cideng: 0,
    tegalgubug: 0,
  };
}

export function parseCount(raw) {
  if (raw === "" || raw === null || raw === undefined) return null;
  return Math.max(0, parseInt(raw, 10) || 0);
}

export function computeSizeCount({ kode, size, sizeRows, loc, entries = {}, totalRaw = "" }) {
  const colored = sizeRows.filter((r) => r.warna !== NO_WARNA);
  const hasColors = colored.length > 0;
  const inputRows = hasColors ? colored : sizeRows;
  const items = inputRows.map((row) => {
    const old = row[loc] ?? 0;
    const entered = parseCount(entries[row.id]);
    return { row, old, next: entered ?? old, entered: entered !== null };
  });
  const colorSum = items.reduce((s, it) => s + it.next, 0);
  const delta = items.reduce((s, it) => s + (it.next - it.old), 0);
  let pending = null;
  let over = false;
  if (hasColors) {
    const row = sizeRows.find((r) => r.warna === NO_WARNA) ?? pendingPlaceholderRow(kode, size);
    const old = row[loc] ?? 0;
    const T = parseCount(totalRaw);
    const next = T !== null ? Math.max(0, T - colorSum) : Math.max(0, old - delta);
    over = T !== null && colorSum > T;
    pending = { row, old, next };
  }
  const changes = [...items.map((it) => ({ row: it.row, old: it.old, next: it.next })), ...(pending ? [pending] : [])]
    .filter((c) => c.next !== c.old);
  const total = colorSum + (pending ? pending.next : 0);
  const systemTotal = items.reduce((s, it) => s + it.old, 0) + (pending ? pending.old : 0);
  return { items, hasColors, pending, colorSum, total, systemTotal, over, changes };
}

export function buildChanged(changes, loc) {
  const out = {};
  for (const c of changes) out[c.row.id] = { [loc]: c.next };
  return out;
}

export function productLocTotal(rows, loc) {
  if (loc === ALL_LOC.key) return rows.reduce((s, r) => s + (r.gudang ?? 0) + (r.cideng ?? 0) + (r.tegalgubug ?? 0) + (r.ngorder ?? 0), 0);
  return rows.reduce((s, r) => s + (r[loc] ?? 0), 0);
}

export function productStatus(counted) {
  return counted ? "sudah" : "belum";
}

// Reshape baris dari tabel stok_opname_counted (shared, lihat queries.js
// useStokOpnameCountedQuery) ke bentuk { [location]: { [kode]: {at, selisih} } }
// yang dipakai StokOpnamePage — sama persis bentuk state lama di Zustand
// persist, supaya logic di komponen tidak perlu berubah.
export function countedRowsToMap(rows) {
  const map = {};
  for (const r of rows ?? []) {
    (map[r.location] ??= {})[r.kode] = { at: r.checked_at, selisih: r.selisih };
  }
  return map;
}

// Admin: "kita suka ga sadar ga ada kode B karena fisiknya udah ga ada di
// gudang" — admin menghitung dgn menyusuri barang FISIK yg kelihatan, jadi
// produk yg fisiknya sudah hilang (dicuri/rusak/dsb) gampang terlewat
// karena tidak ada apapun di rak yg memicu mereka buka produk itu di app.
// Produk begini TETAP tercatat "belum dihitung" sama seperti produk yg
// memang stoknya 0 — makanya butuh penanda terpisah: khusus yg sistem
// masih catat stok > 0 di lokasi ini tapi belum disentuh sesi ini.
export function isRiskyUncounted(kode, locCounted, rows, loc) {
  return !locCounted[kode] && productLocTotal(rows, loc) > 0;
}

// Termasuk ngorder (stok yang sedang dibawa keliling toko) — bukan lokasi
// yang di-opname, tapi tetap harus ikut dihitung total supaya perbandingan
// ke buku potongan tidak kelihatan "kurang" padahal cuma lagi dibawa ngorder.
export function stokAllTotal(rows) {
  return rows.reduce((s, r) => s + (r.gudang ?? 0) + (r.cideng ?? 0) + (r.tegalgubug ?? 0) + (r.ngorder ?? 0), 0);
}

export function pendingWarnaPcs(rows, loc) {
  if (!rows.some((r) => r.warna !== NO_WARNA)) return 0;
  return rows.filter((r) => r.warna === NO_WARNA).reduce((s, r) => s + (r[loc] ?? 0), 0);
}

export function bukuKey(kode, size, warna) {
  return `${kode}__${size}__${warna}`;
}

export function bukuRow(buku, kode, size, warna) {
  return buku?.rows?.[bukuKey(kode, size, warna)];
}

export function bukuSummary(buku, kode, size) {
  return (size ? buku?.sizes?.[`${kode}__${size}`] : buku?.kodes?.[kode]) ?? null;
}

export function bukuCompare(buku, kode, rows, extraDelta = 0) {
  const b = bukuSummary(buku, kode);
  if (!b) return null;
  const stok = stokAllTotal(rows) + extraDelta;
  return { seharusnya: b.seharusnya, stok, selisih: stok - b.seharusnya };
}

// "seharusnya" per satu lokasi (bukan totalan semua lokasi) — admin:
// "seharusnya itu kan untuk semua lokasi, ini agak bingung... bisa ga
// seharusnya ada di cideng sekian, tg sekian, gudang sekian". Buku
// potongan fisik cuma angka total; pembagian ke lokasi dihitung backend
// dari ledger transfer approved (lihat migrasi
// buku_potongan_seharusnya_per_lokasi), tersedia di entry.byLocation.
// loc === ALL_LOC.key (atau tidak diisi) -> tetap totalan semua lokasi,
// sama seperti sebelumnya.
export function bukuSeharusnyaForLoc(entry, loc) {
  if (!entry) return 0;
  if (!loc || loc === ALL_LOC.key) return entry.seharusnya ?? 0;
  return entry.byLocation?.[loc]?.seharusnya ?? 0;
}


export function buildOverflowChanges(changed, rows, loc) {
  const out = [];
  for (const [id, vals] of Object.entries(changed ?? {})) {
    if (vals?.[loc] === undefined) continue;
    const row = rows.find((r) => String(r.id) === String(id));
    if (row) out.push({ size: row.size, warna: row.warna, next: vals[loc] });
  }
  return out;
}

export function applyOverflowPlan(changed, plan, rows, kode) {
  const next = { ...changed };
  for (const sz of plan?.sizes ?? []) {
    for (const a of sz.adjustments ?? []) {
      const row = rows.find(
        (r) => r.kode === kode && r.warna === a.warna && String(r.size).toLowerCase() === String(sz.size).toLowerCase(),
      );
      if (row) next[row.id] = { ...(next[row.id] ?? {}), gudang: a.gudang_to };
    }
  }
  return next;
}

export function buildAllLocChanged(entries, rows) {
  const out = {};
  for (const [key, raw] of Object.entries(entries ?? {})) {
    const n = parseCount(raw);
    if (n === null) continue;
    const idx = key.lastIndexOf(":");
    const id = key.slice(0, idx);
    const loc = key.slice(idx + 1);
    const row = rows.find((r) => String(r.id) === id);
    if (!row || (row[loc] ?? 0) === n) continue;
    out[id] = { ...(out[id] ?? {}), [loc]: n };
  }
  return out;
}

export function changedToFullRows(changed, rows) {
  return Object.entries(changed ?? {}).flatMap(([id, vals]) => {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) return [];
    return [{
      size: row.size,
      warna: row.warna,
      gudang: vals.gudang ?? row.gudang ?? 0,
      cideng: vals.cideng ?? row.cideng ?? 0,
      tegalgubug: vals.tegalgubug ?? row.tegalgubug ?? 0,
      ngorder: vals.ngorder ?? row.ngorder ?? 0,
    }];
  });
}

// Cycle Counting berbasis risiko — kategori A/B/C (dari
// get_cycle_count_kategori, lihat hooks.js) menentukan seberapa sering
// suatu kode "jatuh tempo" dihitung ulang. Kode tanpa kategori
// (tidak pernah/jarang terjual N hari terakhir) default ke "C" --
// paling jarang dihitung.
export const CYCLE_COUNT_FREQUENCY_DAYS = { A: 7, B: 30, C: 90 };

export function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const diffMs = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function computeDueList({ products, kategoriMap, checkedRows, loc }) {
  const lastCheckedByKode = {};
  for (const r of checkedRows ?? []) {
    if (r.location !== loc) continue;
    lastCheckedByKode[r.kode] = r.checked_at;
  }
  return (products ?? [])
    .map((p) => {
      const kategori = kategoriMap?.[p.kode] ?? "C";
      const lastCheckedAt = lastCheckedByKode[p.kode] ?? null;
      const umur = daysSince(lastCheckedAt);
      const batas = CYCLE_COUNT_FREQUENCY_DAYS[kategori] ?? CYCLE_COUNT_FREQUENCY_DAYS.C;
      return {
        kode: p.kode,
        nama: p.nama,
        kategori,
        lastCheckedAt,
        umur,
        overdueBy: umur === Infinity ? Infinity : umur - batas,
      };
    })
    .filter((x) => x.overdueBy > 0)
    .sort((a, b) => {
      if (a.overdueBy === Infinity) return b.overdueBy === Infinity ? 0 : -1;
      if (b.overdueBy === Infinity) return 1;
      return b.overdueBy - a.overdueBy;
    });
}

export function blockingOver(over, changed, rows) {
  const delta = {};
  for (const [id, vals] of Object.entries(changed ?? {})) {
    const row = rows.find((r) => String(r.id) === String(id));
    if (!row) continue;
    const k = String(row.size).toLowerCase();
    for (const loc of ["gudang", "cideng", "tegalgubug", "ngorder"]) {
      if (vals[loc] !== undefined) delta[k] = (delta[k] ?? 0) + (vals[loc] - (row[loc] ?? 0));
    }
  }
  return (over ?? []).filter((o) => (delta[String(o.size).toLowerCase()] ?? 0) > 0);
}
