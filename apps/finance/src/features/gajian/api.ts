import { fetchBatchStock } from "@deera/shared/lib/batchStock";
import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import { localDateStr } from "../../shared/lib/format";
import {
  type FinishingStatus,
  finishedPerKode,
  OFFER_WEEKS,
  statusOf,
  weeksBefore,
} from "./finishingLeft";
import type {
  CmtJahitKirim,
  CmtSetoranFull,
  FinalizeGajianPayload,
  FinishingItem,
  FinishingPayload,
  GajianMinggu,
  GajianRequestPayload,
  GajianTotals,
  GajiCmt,
  GajiFinishing,
  GajiJahit,
  GajiKreatif,
  GajiPotong,
  GajiQC,
  JahitCard,
  JahitPayload,
  KartuItem,
  KodeReconciliation,
  PendingCmtGroup,
  ProdukOption,
  RincianRow,
  SaveGajiArgs,
  StockIntakeRow,
  StokMasukLog,
  StokRow,
  UnlockPreview,
} from "./schema";
import {
  buildKodeReconciliation,
  buildPendingUnits,
  buildReconciliationRow,
  type SoldSummaryMap,
  soldRowsForKode,
} from "./utils";

export async function fetchGajianList(): Promise<GajianMinggu[]> {
  return invokeAction<GajianMinggu[]>(
    FN,
    "list-periode",
    {},
    "Daftar periode gajian belum bisa dimuat.",
  );
}

export async function fetchGajianDetail(id: string): Promise<GajianMinggu> {
  return invokeAction<GajianMinggu>(FN, "get-periode", { id }, "Periode gajian belum bisa dimuat.");
}

const FN = "finance-gajian";

const LOCKED = "Gajian ini sudah dikunci, jadi isinya tidak bisa diubah.";

/** True when the server refused a change because the week is locked. */
export function isLockedError(err: unknown): boolean {
  return (
    err instanceof Error && /^Gajian (ini sudah dikunci|periode ini sudah final)/.test(err.message)
  );
}

/** Like invokeAction, and takes the lock message out of the general text around it. */
async function changeWeek<T>(action: string, input: unknown, fallbackError: string): Promise<T> {
  try {
    return await invokeAction<T>(FN, action, input, fallbackError);
  } catch (err) {
    if (err instanceof Error && err.message.includes(LOCKED)) throw new Error(LOCKED);
    throw err;
  }
}

type Team = "potong" | "qc" | "kreatif" | "cmt" | "finishing";

async function saveTeam(
  team: Team,
  payload: unknown,
  editingId: string | null | undefined,
  fallbackError: string,
): Promise<string | null> {
  const { id } = await changeWeek<{ id: string | null }>(
    "save-team",
    { team, id: editingId ?? null, payload },
    fallbackError,
  );
  return id ?? editingId ?? null;
}

async function removeTeam(team: Team, id: string, fallbackError: string): Promise<void> {
  await changeWeek("remove-team", { team, id }, fallbackError);
}

async function fetchTeamRows<T>(team: string, gajianId: string): Promise<T[]> {
  return invokeAction<T[]>(FN, "team-rows", { team, gajianId }, "Data gaji tim belum bisa dimuat.");
}

async function fetchRincian<T>(team: string, gajianId: string): Promise<RincianRow<T>[]> {
  return invokeAction<RincianRow<T>[]>(
    FN,
    "rincian-rows",
    { team, gajianId },
    "Rincian gaji belum bisa dimuat.",
  );
}

async function lookup<T>(name: string, fallbackError: string): Promise<T[]> {
  return invokeAction<T[]>(FN, "lookup", { name }, fallbackError);
}

async function callRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error?.code === "P0001") throw new Error(error.message);
  if (error) throw error;
  return data as T;
}

export async function createGajianPeriode(tanggalSabtu: string): Promise<string> {
  return callRpc<string>("create_gajian_periode", { p_tanggal_sabtu: tanggalSabtu });
}

export async function deleteGajianPeriode(id: string): Promise<void> {
  await callRpc("delete_gajian_periode", { p_gajian_id: id });
}

export async function saveGajianRequest(
  gajianId: string,
  { pettycash, tambahan, kasbonDeductions, totalRequest }: GajianRequestPayload,
): Promise<void> {
  await changeWeek(
    "save-request",
    { gajianId, pettycash, tambahan, kasbonDeductions, totalRequest },
    "Tambahan dan kas belum tersimpan.",
  );
}

export async function finalizeGajian(
  gajianId: string,
  { pettycash, tambahan, kasbonDeductions, totalRequest }: FinalizeGajianPayload,
): Promise<void> {
  await callRpc("finalize_gajian", {
    p_gajian_id: gajianId,
    p_pettycash: Number(pettycash) || 0,
    p_tambahan: tambahan ?? [],
    p_kasbon_deductions: kasbonDeductions ?? [],
    p_total_request: Number(totalRequest) || 0,
    p_tanggal: localDateStr(),
  });
}

export async function fetchUnlockPreview(gajianId: string): Promise<UnlockPreview> {
  return callRpc<UnlockPreview>("unlock_gajian", { p_gajian_id: gajianId, p_apply: false });
}

export async function unlockGajian(gajianId: string): Promise<void> {
  await callRpc("unlock_gajian", { p_gajian_id: gajianId, p_apply: true });
}

export async function fetchGajianTotals(gajianId: string): Promise<GajianTotals> {
  const t = await invokeAction<Omit<GajianTotals, "gaji">>(
    FN,
    "totals",
    { gajianId },
    "Total gaji belum bisa dihitung.",
  );
  const gaji = Object.values(t).reduce<number>((s, v) => s + (Number(v) || 0), 0);
  return { ...t, gaji } as GajianTotals;
}

export async function fetchKaryawanIdsInGajian(gajianId: string): Promise<string[]> {
  return invokeAction<string[]>(
    FN,
    "karyawan-ids",
    { gajianId },
    "Daftar karyawan di periode ini belum bisa dimuat.",
  );
}

export async function fetchPotongForRincian(gajianId: string): Promise<RincianRow<GajiPotong>[]> {
  return fetchRincian<GajiPotong>("potong", gajianId);
}

export async function fetchJahitForRincian(gajianId: string): Promise<RincianRow<GajiJahit>[]> {
  return fetchRincian<GajiJahit>("jahit", gajianId);
}

export async function fetchQCForRincian(gajianId: string): Promise<RincianRow<GajiQC>[]> {
  return fetchRincian<GajiQC>("qc", gajianId);
}

export async function fetchKreatifForRincian(gajianId: string): Promise<RincianRow<GajiKreatif>[]> {
  return fetchRincian<GajiKreatif>("kreatif", gajianId);
}

export async function fetchFinishingForRincian(
  gajianId: string,
): Promise<RincianRow<GajiFinishing>[]> {
  return fetchRincian<GajiFinishing>("finishing", gajianId);
}

export async function fetchPotong(gajianId: string): Promise<GajiPotong[]> {
  return fetchTeamRows<GajiPotong>("potong", gajianId);
}

export async function savePotong({ payload, editingId }: SaveGajiArgs): Promise<void> {
  await saveTeam("potong", payload, editingId, "Data gaji potong belum tersimpan.");
}

export async function deletePotong(id: string): Promise<void> {
  await removeTeam("potong", id, "Data gaji potong belum terhapus.");
}

export async function fetchJahit(gajianId: string): Promise<GajiJahit[]> {
  return fetchTeamRows<GajiJahit>("jahit", gajianId);
}

export async function fetchJahitCardById(id: string): Promise<JahitCard | null> {
  return invokeAction<JahitCard | null>(FN, "jahit-card", { id }, "Kartu jahit belum bisa dimuat.");
}

export async function fetchJahitSetoran(karyawanId: string): Promise<JahitCard[]> {
  const rows = await invokeAction<JahitCard[] | null>(
    FN,
    "jahit-setoran",
    { karyawanId },
    "Setoran jahit belum bisa dimuat.",
  );
  return rows ?? [];
}

// Kartu yang dipakai (jahit_card_id) di suatu entri gaji ditandai "done" +
// ditautkan (gajian_jahit_id) supaya tidak bisa ke-scan dobel tanpa sadar;
// kartu yang dilepas dari entri (dihapus/diedit) dikembalikan ke
// ready_finishing supaya bisa di-scan ulang. Lihat
// supabase/migrations/20261023_jahit_kartu_full_auto.sql.
export async function saveJahit({
  payload,
  editingId,
}: SaveGajiArgs<JahitPayload>): Promise<string> {
  return callRpc<string>("save_gaji_jahit", { p_id: editingId ?? null, p_payload: payload });
}

export async function deleteJahit(id: string): Promise<void> {
  await callRpc("delete_gaji_jahit", { p_id: id });
}

export async function fetchFinishing(gajianId: string): Promise<GajiFinishing | null> {
  return invokeAction<GajiFinishing | null>(
    FN,
    "get-finishing",
    { gajianId },
    "Data gaji finishing belum bisa dimuat.",
  );
}

export async function saveFinishing({
  payload,
  editingId,
}: SaveGajiArgs<FinishingPayload>): Promise<string | null> {
  return saveTeam("finishing", payload, editingId, "Data gaji finishing belum tersimpan.");
}

export async function deleteFinishing(id: string): Promise<void> {
  await removeTeam("finishing", id, "Data gaji finishing belum terhapus.");
}

// The last three are missing until the matching finance-gajian version is installed.
interface KodeStockData {
  cards: JahitCard[];
  cmt: CmtJahitKirim[];
  stok: StokRow[];
  finished?: number;
  cut?: number;
  loggedHere?: number;
}

export async function loadFinishingReconciliation(
  items: FinishingItem[] | null | undefined,
  gajianFinishingId: string | null = null,
): Promise<Record<string, KodeReconciliation>> {
  const results: Record<string, KodeReconciliation> = {};
  const jumlahByKode = new Map<string, number>();
  for (const it of items ?? []) {
    if (!it.kode_produk) continue;
    const jumlah = (jumlahByKode.get(it.kode_produk) ?? 0) + (Number(it.jumlah) || 0);
    jumlahByKode.set(it.kode_produk, jumlah);
  }
  const kodes = [...jumlahByKode.keys()];
  if (kodes.length === 0) return results;
  const { soldMap, byKode } = await invokeAction<{
    soldMap: SoldSummaryMap;
    byKode: Record<string, KodeStockData>;
  }>(
    FN,
    "reconciliation-data",
    { kodes, gajianFinishingId },
    "Data rekonsiliasi finishing belum bisa dimuat.",
  );
  const batchStock = await fetchBatchStock(kodes);
  for (const [kode, jumlah] of jumlahByKode) {
    const src: KodeStockData = byKode[kode] ?? { cards: [], cmt: [], stok: [] };
    const dariBatch = batchStock.filter((b) => b.kode === kode);
    const belumDicek = dariBatch.filter((b) => b.unchecked > 0);
    const loggedHere = src.loggedHere ?? 0;
    const sisa = jumlah - loggedHere;
    const cards = sisa > 0 ? buildPendingUnits(src.cards, src.cmt, sisa) : [];
    let logRows: StokMasukLog[] = [];
    if (sisa > 0 && cards.length === 0) {
      logRows =
        belumDicek.length > 0
          ? belumDicek.map((b) => ({ size: b.size, warna: b.warna, qty_kartu: b.unchecked }))
          : await fetchStokMasukLogByKode(kode);
    }
    // Pieces of a new batch that nobody checked yet are in stock without being finished.
    const finished =
      src.finished == null
        ? undefined
        : src.finished + belumDicek.reduce((s, b) => s + b.unchecked, 0);
    const limits = [finished, src.cut || undefined].filter((n): n is number => n != null);

    results[kode] = buildKodeReconciliation({
      item: { kode_produk: kode, jumlah },
      cards,
      soldRows: soldRowsForKode(soldMap, kode),
      stokRows: src.stok,
      batchStock: dariBatch,
      logRows,
      loggedHere,
      limit: limits.length > 0 ? Math.min(...limits) : null,
    });
  }
  return results;
}

/** Reads what was produced and finished per code, in the order of `kodes`. */
export async function fetchFinishingStatus(kodes: string[]): Promise<FinishingStatus[]> {
  if (kodes.length === 0) return [];
  const { byKode } = await invokeAction<{ byKode: Record<string, KodeStockData> }>(
    FN,
    "reconciliation-data",
    { kodes, gajianFinishingId: null },
    "Sisa finishing per kode belum bisa dihitung.",
  );
  return kodes.map((kode) => {
    const src = byKode[kode];
    if (src?.finished == null || src.cut == null) {
      throw new Error("Sisa finishing per kode belum bisa dihitung.");
    }
    return statusOf(kode, { ...src, cut: src.cut, finished: src.finished });
  });
}

/**
 * Codes whose finishing is not fully paid, newest production first. The weeks around it only
 * narrow the search down; the pcs come from all weeks.
 */
export async function fetchUnpaidFinishing(
  gajianId: string,
  alsoKodes: string[],
): Promise<FinishingStatus[]> {
  const weeks = await fetchGajianList();
  const saturday = weeks.find((w) => w.id === gajianId)?.tanggal_sabtu ?? localDateStr();
  const since = weeksBefore(saturday, OFFER_WEEKS);
  const recent = weeks.filter((w) => (w.tanggal_sabtu ?? "") >= since);
  const [finishing, batches, cutByKode, { jahitRows }] = await Promise.all([
    Promise.all(recent.map((w) => fetchFinishingForRincian(w.id))),
    lookup<{ kode_produk: string | null; tanggal_produksi?: string | null; created_at?: string }>(
      "upah-jahit-batch",
      "Daftar produksi belum bisa dimuat.",
    ),
    fetchProduksiTotalByKode(),
    fetchPendingCmtSetoran(),
  ]);
  const finished = finishedPerKode(finishing.flat());
  const produced = batches
    .filter((b) => (b.tanggal_produksi ?? b.created_at ?? "") >= since)
    .map((b) => b.kode_produk);
  const open = [...produced, ...jahitRows.map((r) => r.kode_produk)].filter(
    (k): k is string => !!k && (cutByKode[k] ?? 0) > (finished[k] ?? 0),
  );
  return fetchFinishingStatus([...new Set([...alsoKodes, ...open])]);
}

export async function fetchStokMasukLogByKode(kode: string | undefined): Promise<StokMasukLog[]> {
  return invokeAction<StokMasukLog[]>(
    FN,
    "stok-masuk-log",
    { kode: kode ?? null },
    "Riwayat stok masuk belum bisa dimuat.",
  );
}

export async function applyFinishingStockIntake({
  rows,
  gajianFinishingId,
}: {
  rows: StockIntakeRow[] | null | undefined;
  gajianFinishingId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
}): Promise<{ ditambahkan: number; dikurangi: number; dilewati: number }> {
  const hasil = { ditambahkan: 0, dikurangi: 0, dilewati: 0 };
  const list = (rows ?? []).filter((r) => r?.kode && r.size && r.warna);
  if (!list.length) return hasil;

  const kodes = [...new Set(list.map((r) => r.kode))];
  const { soldMap, stok } = await invokeAction<{ soldMap: SoldSummaryMap; stok: StokRow[] }>(
    FN,
    "intake-data",
    { kodes },
    "Stok terbaru belum bisa dimuat.",
  );
  const batchStock = await fetchBatchStock(kodes);
  const stokByKode: Record<string, StokRow[]> = {};
  for (const r of stok ?? []) {
    const k = r.kode as string;
    if (!stokByKode[k]) stokByKode[k] = [];
    stokByKode[k].push(r);
  }

  const candidates: StockIntakeRow[] = [];
  for (const raw of list) {
    const row = buildReconciliationRow({
      ...raw,
      soldRows: soldRowsForKode(soldMap, raw.kode),
      stokRows: stokByKode[raw.kode] ?? [],
      batchStock: batchStock.filter((b) => b.kode === raw.kode),
    }) as StockIntakeRow;
    const known =
      Boolean(row.cardId || row.cmtKirimId || row.fromBatch) && Number(row.qtyKartu) > 0;
    if (row.qtyDitambahkan > 0 || known) candidates.push(row);
  }
  if (candidates.length === 0) return hasil;

  const logged = await invokeAction<boolean[]>(
    FN,
    "intake-logged",
    {
      gajianFinishingId: gajianFinishingId ?? null,
      rows: candidates.map((r) => ({
        cardId: r.cardId ?? null,
        cmtKirimId: r.cmtKirimId ?? null,
        kode: r.kode,
        size: r.size,
        warna: r.warna,
      })),
    },
    "Riwayat stok masuk belum bisa dicek.",
  );

  const pRows: StockIntakeRow[] = [];
  candidates.forEach((row, i) => {
    if (logged[i]) {
      if (row.qtyDitambahkan !== 0) hasil.dilewati += 1;
      return;
    }
    pRows.push({ ...row, qtyKartu: Number(row.qtyKartu) || 0 });
    hasil.ditambahkan += Math.max(0, row.qtyDitambahkan);
    hasil.dikurangi += Math.max(0, -row.qtyDitambahkan);
  });
  if (pRows.length === 0) return hasil;
  await callRpc("apply_finishing_stock_intake", {
    p_gajian_finishing_id: gajianFinishingId ?? null,
    p_rows: pRows,
  });
  return hasil;
}

export async function fetchQC(gajianId: string): Promise<GajiQC[]> {
  return fetchTeamRows<GajiQC>("qc", gajianId);
}

export async function saveQC({ payload, editingId }: SaveGajiArgs): Promise<void> {
  await saveTeam("qc", payload, editingId, "Data gaji QC belum tersimpan.");
}

export async function deleteQC(id: string): Promise<void> {
  await removeTeam("qc", id, "Data gaji QC belum terhapus.");
}

export async function fetchKreatif(gajianId: string): Promise<GajiKreatif[]> {
  return fetchTeamRows<GajiKreatif>("kreatif", gajianId);
}

export async function saveKreatif({ payload, editingId }: SaveGajiArgs): Promise<void> {
  await saveTeam("kreatif", payload, editingId, "Data gaji kreatif belum tersimpan.");
}

export async function deleteKreatif(id: string): Promise<void> {
  await removeTeam("kreatif", id, "Data gaji kreatif belum terhapus.");
}

export async function fetchCmt(gajianId: string): Promise<GajiCmt[]> {
  return fetchTeamRows<GajiCmt>("cmt", gajianId);
}

export async function saveCmt({ payload, editingId }: SaveGajiArgs): Promise<void> {
  await saveTeam("cmt", payload, editingId, "Data gaji CMT belum tersimpan.");
}

export async function deleteCmt(id: string): Promise<void> {
  await removeTeam("cmt", id, "Data gaji CMT belum terhapus.");
}

// Admin: setoran CMT (Jahit-saja sudah disetor/diserap Finishing, atau
// Full yang langsung masuk stok) yang belum ditautkan ke suatu gaji_cmt —
// acuan seksi "Setoran CMT belum tergaji" di TabCmt, pengganti isi manual.
export async function fetchPendingCmtSetoran(): Promise<{
  jahitRows: CmtJahitKirim[];
  fullRows: CmtSetoranFull[];
}> {
  return invokeAction(FN, "pending-cmt", {}, "Setoran CMT belum bisa dimuat.");
}

export async function syncPendingCmtIntoGajian({
  gajianId,
  group,
}: {
  gajianId: string;
  group: PendingCmtGroup;
}): Promise<string> {
  return callRpc<string>("sync_pending_cmt_into_gajian", {
    p_gajian_id: gajianId,
    p_group: group,
  });
}

export async function fetchProdukList(): Promise<ProdukOption[]> {
  return lookup<ProdukOption>("produk", "Daftar produk belum bisa dimuat.");
}

export async function fetchCmtVendorNames(): Promise<string[]> {
  const rows = await lookup<{ nama: string | null }>(
    "cmt-vendor",
    "Daftar vendor CMT belum bisa dimuat.",
  );
  return rows.map((r) => r.nama?.trim() ?? "").filter(Boolean);
}

export async function fetchUpahJahitByKode(): Promise<Record<string, number>> {
  const data = await lookup<{ kode_produk: string | null; upah_jahit: unknown }>(
    "upah-jahit-batch",
    "Upah jahit per kode belum bisa dimuat.",
  );

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.kode_produk || map[row.kode_produk] !== undefined) continue;
    map[row.kode_produk] = Number(row.upah_jahit) || 0;
  }
  return map;
}

export async function fetchUpahJahitHistoryByKode(): Promise<Record<string, number>> {
  const data = await lookup<{ kartu_items: KartuItem[] | null }>(
    "upah-jahit-history",
    "Riwayat upah jahit belum bisa dimuat.",
  );

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    for (const item of (row.kartu_items ?? []) as KartuItem[]) {
      if (!item?.kode || map[item.kode] !== undefined) continue;
      const upah = Number(item.upah) || 0;
      if (upah > 0) map[item.kode] = upah;
    }
  }
  return map;
}

export async function fetchProduksiTotalByKode(): Promise<Record<string, number>> {
  const data = await lookup<{ kode_produk: string | null; sizes: unknown }>(
    "produksi-sizes",
    "Total produksi per kode belum bisa dimuat.",
  );

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.kode_produk) continue;
    const sizes = (row.sizes ?? []) as { warna?: { qty?: unknown }[] | null }[];
    const batchQty = sizes.reduce(
      (s, sz) => s + (sz.warna ?? []).reduce((ss, w) => ss + (Number(w.qty) || 0), 0),
      0,
    );
    map[row.kode_produk] = (map[row.kode_produk] ?? 0) + batchQty;
  }
  return map;
}

export async function fetchKancingHppByKode(): Promise<Record<string, number>> {
  const data = await lookup<{ kode_produk: string | null; kancing_qty: unknown }>(
    "kancing-hpp",
    "Jumlah kancing per kode belum bisa dimuat.",
  );

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.kode_produk) continue;
    map[row.kode_produk] = Number(row.kancing_qty) || 0;
  }
  return map;
}

export async function syncKancingHppFromFinishing(
  items: FinishingItem[] | null | undefined,
): Promise<{ updated: string[] }> {
  const candidates = (items ?? []).filter((it) => it.kode_produk && Number(it.kancing_per_pcs) > 0);
  if (candidates.length === 0) return { updated: [] };
  return invokeAction<{ updated: string[] }>(
    FN,
    "sync-kancing-hpp",
    {
      items: candidates.map((it) => ({
        kode_produk: it.kode_produk,
        kancing_per_pcs: it.kancing_per_pcs,
      })),
    },
    "Jumlah kancing di Template HPP belum diperbarui.",
  );
}
