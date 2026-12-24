import { supabase } from "@deera/shared/lib/supabase";
import { localDateStr } from "../../shared/lib/format";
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
} from "./schema";
import {
  buildKodeReconciliation,
  buildPendingUnits,
  buildReconciliationRow,
  type SoldSummaryMap,
  soldRowsForKode,
} from "./utils";

export async function fetchGajianList(): Promise<GajianMinggu[]> {
  const { data, error } = await supabase
    .from("gajian_minggu")
    .select("*")
    .order("tanggal_sabtu", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchGajianDetail(id: string): Promise<GajianMinggu> {
  const { data, error } = await supabase.from("gajian_minggu").select("*").eq("id", id).single();
  if (error) throw error;
  return data;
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
  const { error } = await supabase
    .from("gajian_minggu")
    .update({
      pettycash,
      tambahan,
      kasbon_deductions: kasbonDeductions,
      total_request: totalRequest,
    })
    .eq("id", gajianId);
  if (error) throw error;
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

export async function fetchGajianTotals(gajianId: string): Promise<GajianTotals> {
  const [p, j, f, q, k, c] = await Promise.all([
    supabase.from("gaji_potong").select("total_upah").eq("gajian_id", gajianId),
    supabase.from("gaji_jahit").select("total_upah").eq("gajian_id", gajianId),
    supabase.from("gaji_finishing").select("total_upah").eq("gajian_id", gajianId),
    supabase.from("gaji_qc").select("total_upah").eq("gajian_id", gajianId),
    supabase.from("gaji_kreatif").select("total_upah").eq("gajian_id", gajianId),
    supabase.from("gaji_cmt").select("total_upah").eq("gajian_id", gajianId),
  ]);
  const sum = (res: { data: { total_upah: number | null }[] | null }) =>
    (res.data ?? []).reduce((s, r) => s + (r.total_upah || 0), 0);
  const t: Omit<GajianTotals, "gaji"> & { gaji?: number } = {
    potong: sum(p),
    jahit: sum(j),
    finishing: sum(f),
    qa: sum(q),
    kreatif: sum(k),
    cmt: sum(c),
  };
  t.gaji = Object.values(t).reduce<number>((s, v) => s + (v ?? 0), 0);
  return t as GajianTotals;
}

export async function fetchKaryawanIdsInGajian(gajianId: string): Promise<string[]> {
  const [p, j, q, k, f] = await Promise.all([
    supabase.from("gaji_potong").select("karyawan_id").eq("gajian_id", gajianId),
    supabase.from("gaji_jahit").select("karyawan_id").eq("gajian_id", gajianId),
    supabase.from("gaji_qc").select("karyawan_id").eq("gajian_id", gajianId),
    supabase.from("gaji_kreatif").select("karyawan_id").eq("gajian_id", gajianId),
    supabase.from("gaji_finishing").select("karyawan_id").eq("gajian_id", gajianId),
  ]);
  return [
    ...new Set(
      [
        ...(p.data ?? []).map((r) => r.karyawan_id),
        ...(j.data ?? []).map((r) => r.karyawan_id),
        ...(q.data ?? []).map((r) => r.karyawan_id),
        ...(k.data ?? []).map((r) => r.karyawan_id),
        ...(f.data ?? []).map((r) => r.karyawan_id),
      ].filter((id): id is string => Boolean(id)),
    ),
  ];
}

export async function fetchPotongForRincian(gajianId: string): Promise<RincianRow<GajiPotong>[]> {
  const { data, error } = await supabase
    .from("gaji_potong")
    .select(
      "karyawan(nama, no_rekening, nama_bank, tim), total_upah, jumlah_pola, jumlah_sampel, qty_potongan, tarif_potongan",
    )
    .eq("gajian_id", gajianId);
  if (error) throw error;
  return (data ?? []) as unknown as RincianRow<GajiPotong>[];
}

export async function fetchJahitForRincian(gajianId: string): Promise<RincianRow<GajiJahit>[]> {
  const { data, error } = await supabase
    .from("gaji_jahit")
    .select("karyawan(nama, no_rekening, nama_bank, tim), total_upah, kartu_items, permak_items")
    .eq("gajian_id", gajianId);
  if (error) throw error;
  return (data ?? []) as unknown as RincianRow<GajiJahit>[];
}

export async function fetchQCForRincian(gajianId: string): Promise<RincianRow<GajiQC>[]> {
  const { data, error } = await supabase
    .from("gaji_qc")
    .select("karyawan(nama, no_rekening, nama_bank, tim), total_upah, jumlah_pcs")
    .eq("gajian_id", gajianId);
  if (error) throw error;
  return (data ?? []) as unknown as RincianRow<GajiQC>[];
}

export async function fetchKreatifForRincian(gajianId: string): Promise<RincianRow<GajiKreatif>[]> {
  const { data, error } = await supabase
    .from("gaji_kreatif")
    .select(
      "karyawan(nama, no_rekening, nama_bank, tim), total_upah, jumlah_video, jumlah_foto, jumlah_logo",
    )
    .eq("gajian_id", gajianId);
  if (error) throw error;
  return (data ?? []) as unknown as RincianRow<GajiKreatif>[];
}

export async function fetchFinishingForRincian(
  gajianId: string,
): Promise<RincianRow<GajiFinishing>[]> {
  const { data, error } = await supabase
    .from("gaji_finishing")
    .select("karyawan(nama, no_rekening, nama_bank, tim), total_upah, items")
    .eq("gajian_id", gajianId);
  if (error) throw error;
  return (data ?? []) as unknown as RincianRow<GajiFinishing>[];
}

export async function fetchPotong(gajianId: string): Promise<GajiPotong[]> {
  const { data, error } = await supabase
    .from("gaji_potong")
    .select("*, karyawan(nama)")
    .eq("gajian_id", gajianId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function savePotong({ payload, editingId }: SaveGajiArgs): Promise<void> {
  const { error } = editingId
    ? await supabase.from("gaji_potong").update(payload).eq("id", editingId)
    : await supabase.from("gaji_potong").insert(payload);
  if (error) throw error;
}

export async function deletePotong(id: string): Promise<void> {
  const { error } = await supabase.from("gaji_potong").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchJahit(gajianId: string): Promise<GajiJahit[]> {
  const { data, error } = await supabase
    .from("gaji_jahit")
    .select("*, karyawan(nama)")
    .eq("gajian_id", gajianId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function fetchJahitCardById(id: string): Promise<JahitCard | null> {
  const { data, error } = await supabase
    .from("jahit_cards")
    .select("*, produksi_batch(upah_jahit, tukang_potong_nama)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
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
  const { data, error } = await supabase
    .from("gaji_finishing")
    .select("*")
    .eq("gajian_id", gajianId)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function saveFinishing({
  payload,
  editingId,
}: SaveGajiArgs<FinishingPayload>): Promise<string | null> {
  const { data, error } = editingId
    ? await supabase
        .from("gaji_finishing")
        .update(payload)
        .eq("id", editingId)
        .select("id")
        .single()
    : await supabase.from("gaji_finishing").insert(payload).select("id").single();
  if (error) throw error;
  return data?.id ?? editingId ?? null;
}

export async function deleteFinishing(id: string): Promise<void> {
  const { error } = await supabase.from("gaji_finishing").delete().eq("id", id);
  if (error) throw error;
}

async function fetchSoldSummaryByVariant(): Promise<SoldSummaryMap> {
  const { data, error } = await supabase.rpc("get_sold_summary_by_variant");
  if (error) throw error;
  return data ?? {};
}

export async function loadFinishingReconciliation(
  items: FinishingItem[] | null | undefined,
): Promise<Record<string, KodeReconciliation>> {
  const results: Record<string, KodeReconciliation> = {};
  if (!(items ?? []).length) return results;
  const soldMap = await fetchSoldSummaryByVariant();
  for (const item of items ?? []) {
    const kode = item.kode_produk;
    const [cardsRes, cmtRes, stokRes] = await Promise.all([
      supabase
        .from("jahit_cards")
        .select("*, stok_masuk_log(id)")
        .eq("kode_produk", kode)
        .is("cmt_jahit_kirim_id", null)
        .order("created_at"),
      supabase
        .from("cmt_jahit_kirim")
        .select("*")
        .eq("kode_produk", kode)
        .eq("status", "setor")
        .order("created_at"),
      supabase.from("stok_warna").select("*").eq("kode", kode),
    ]);
    if (cardsRes.error) throw cardsRes.error;
    if (cmtRes.error) throw cmtRes.error;
    if (stokRes.error) throw stokRes.error;

    const cards = buildPendingUnits(cardsRes.data ?? [], cmtRes.data ?? [], item.jumlah);
    let logRows: StokMasukLog[] = [];
    if (cards.length === 0) {
      logRows = await fetchStokMasukLogByKode(kode);
    }

    results[kode as string] = buildKodeReconciliation({
      item,
      cards,
      soldRows: soldRowsForKode(soldMap, kode),
      stokRows: stokRes.data ?? [],
      logRows,
    });
  }
  return results;
}

export async function fetchStokMasukLogByKode(kode: string | undefined): Promise<StokMasukLog[]> {
  const { data, error } = await supabase
    .from("stok_masuk_log")
    .select("size, warna, qty_kartu, created_at")
    .eq("kode", kode)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

async function isIntakeAlreadyLogged(
  row: StockIntakeRow,
  gajianFinishingId: string | null | undefined,
): Promise<boolean> {
  let q = supabase.from("stok_masuk_log").select("id");
  if (row.cardId) q = q.eq("jahit_card_id", row.cardId);
  else if (row.cmtKirimId) q = q.eq("cmt_jahit_kirim_id", row.cmtKirimId);
  else if (gajianFinishingId)
    q = q
      .eq("gajian_finishing_id", gajianFinishingId)
      .eq("kode", row.kode)
      .eq("size", row.size)
      .eq("warna", row.warna);
  else return false;
  const { data, error } = await q.limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}

async function fetchFreshStokByKode(kodes: string[]): Promise<Record<string, StokRow[]>> {
  if (!kodes.length) return {};
  const { data, error } = await supabase.from("stok_warna").select("*").in("kode", kodes);
  if (error) throw error;
  const byKode: Record<string, StokRow[]> = {};
  for (const r of (data ?? []) as StokRow[]) {
    const k = r.kode as string;
    if (!byKode[k]) byKode[k] = [];
    byKode[k].push(r);
  }
  return byKode;
}

export async function applyFinishingStockIntake({
  rows,
  gajianFinishingId,
}: {
  rows: StockIntakeRow[] | null | undefined;
  gajianFinishingId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
}): Promise<{ ditambahkan: number; dilewati: number }> {
  const hasil = { ditambahkan: 0, dilewati: 0 };
  const list = (rows ?? []).filter((r) => r?.kode && r.size && r.warna);
  if (!list.length) return hasil;

  const [soldMap, stokByKode] = await Promise.all([
    fetchSoldSummaryByVariant(),
    fetchFreshStokByKode([...new Set(list.map((r) => r.kode))]),
  ]);

  const pRows: StockIntakeRow[] = [];
  for (const raw of list) {
    const row = buildReconciliationRow({
      ...raw,
      soldRows: soldRowsForKode(soldMap, raw.kode),
      stokRows: stokByKode[raw.kode] ?? [],
    }) as StockIntakeRow;
    if (row.qtyDitambahkan <= 0) continue;
    if (await isIntakeAlreadyLogged(row, gajianFinishingId)) {
      hasil.dilewati += 1;
      continue;
    }
    pRows.push({ ...row, qtyKartu: Number(row.qtyKartu) || 0 });
    hasil.ditambahkan += row.qtyDitambahkan;
  }
  if (pRows.length === 0) return hasil;
  await callRpc("apply_finishing_stock_intake", {
    p_gajian_finishing_id: gajianFinishingId ?? null,
    p_rows: pRows,
  });
  return hasil;
}

export async function fetchQC(gajianId: string): Promise<GajiQC[]> {
  const { data, error } = await supabase
    .from("gaji_qc")
    .select("*, karyawan(nama)")
    .eq("gajian_id", gajianId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function saveQC({ payload, editingId }: SaveGajiArgs): Promise<void> {
  const { error } = editingId
    ? await supabase.from("gaji_qc").update(payload).eq("id", editingId)
    : await supabase.from("gaji_qc").insert(payload);
  if (error) throw error;
}

export async function deleteQC(id: string): Promise<void> {
  const { error } = await supabase.from("gaji_qc").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchKreatif(gajianId: string): Promise<GajiKreatif[]> {
  const { data, error } = await supabase
    .from("gaji_kreatif")
    .select("*, karyawan(nama)")
    .eq("gajian_id", gajianId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function saveKreatif({ payload, editingId }: SaveGajiArgs): Promise<void> {
  const { error } = editingId
    ? await supabase.from("gaji_kreatif").update(payload).eq("id", editingId)
    : await supabase.from("gaji_kreatif").insert(payload);
  if (error) throw error;
}

export async function deleteKreatif(id: string): Promise<void> {
  const { error } = await supabase.from("gaji_kreatif").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchCmt(gajianId: string): Promise<GajiCmt[]> {
  const { data, error } = await supabase
    .from("gaji_cmt")
    .select("*")
    .eq("gajian_id", gajianId)
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

export async function saveCmt({ payload, editingId }: SaveGajiArgs): Promise<void> {
  const { error } = editingId
    ? await supabase.from("gaji_cmt").update(payload).eq("id", editingId)
    : await supabase.from("gaji_cmt").insert(payload);
  if (error) throw error;
}

export async function deleteCmt(id: string): Promise<void> {
  const { error } = await supabase.from("gaji_cmt").delete().eq("id", id);
  if (error) throw error;
}

// Admin: setoran CMT (Jahit-saja sudah disetor/diserap Finishing, atau
// Full yang langsung masuk stok) yang belum ditautkan ke suatu gaji_cmt —
// acuan seksi "Setoran CMT belum tergaji" di TabCmt, pengganti isi manual.
export async function fetchPendingCmtSetoran(): Promise<{
  jahitRows: CmtJahitKirim[];
  fullRows: CmtSetoranFull[];
}> {
  const [jahitRes, fullRes] = await Promise.all([
    supabase
      .from("cmt_jahit_kirim")
      .select("*")
      .in("status", ["setor", "selesai"])
      .is("gaji_cmt_id", null)
      .eq("dibayar_langsung", false)
      .order("created_at"),
    supabase.from("cmt_setoran_full").select("*").is("gaji_cmt_id", null).order("created_at"),
  ]);
  if (jahitRes.error) throw jahitRes.error;
  if (fullRes.error) throw fullRes.error;
  return { jahitRows: jahitRes.data ?? [], fullRows: fullRes.data ?? [] };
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
  const { data, error } = await supabase
    .from("products")
    .select("kode, nama, variants, warna")
    .order("kode");
  if (error) throw error;
  return data ?? [];
}

export async function fetchUpahJahitByKode(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("produksi_batch")
    .select("kode_produk, upah_jahit, tanggal_produksi, created_at")
    .order("tanggal_produksi", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;

  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.kode_produk || map[row.kode_produk] !== undefined) continue;
    map[row.kode_produk] = Number(row.upah_jahit) || 0;
  }
  return map;
}

export async function fetchUpahJahitHistoryByKode(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("gaji_jahit")
    .select("kartu_items, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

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
  const { data, error } = await supabase.from("produksi_batch").select("kode_produk, sizes");
  if (error) throw error;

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
  const { data, error } = await supabase.from("hpp_template").select("kode_produk, kancing_qty");
  if (error) throw error;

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

  const kodes = [...new Set(candidates.map((it) => it.kode_produk as string))];
  const { data: templates, error } = await supabase
    .from("hpp_template")
    .select("kode_produk, kancing_qty")
    .in("kode_produk", kodes);
  if (error) throw error;

  const updated: string[] = [];
  for (const it of candidates) {
    const kodeProduk = it.kode_produk as string;
    if (updated.includes(kodeProduk)) continue;
    const tpl = (templates ?? []).find((t) => t.kode_produk === it.kode_produk);
    if (!tpl) continue;
    if (Number(tpl.kancing_qty) > 0) continue;

    const { error: updErr } = await supabase
      .from("hpp_template")
      .update({ kancing_qty: Number(it.kancing_per_pcs) })
      .eq("kode_produk", kodeProduk);
    if (updErr) throw updErr;
    updated.push(kodeProduk);
  }
  return { updated };
}
