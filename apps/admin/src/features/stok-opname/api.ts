import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { supabase } from "@deera/shared/lib/supabase";
import { fetchRejects } from "../produk/api";
import type {
  BukuPotonganData,
  CheckStokSemuaParams,
  CheckStokSemuaResult,
  CycleCountCheckedRow,
  CycleCountKategoriMap,
  JahitDikerjakanRow,
  MarkStokOpnameCountedParams,
  OverflowPlan,
  PlanOpnameOverflowParams,
  SaveStokOpnameParams,
  StokOpnameCountedRow,
  StokWarnaRow,
} from "./schema";
import { bukuKey, isSyntheticStokId, parseSyntheticStokId, takeRejectsOff } from "./utils";

function opname<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("stok-opname-crud", action, input);
}

export const fetchAllStokWarna = () => opname<StokWarnaRow[]>("stok-warna");

export const fetchJahitDikerjakan = () => opname<JahitDikerjakanRow[]>("jahit-dikerjakan");

export const fetchCycleCountChecked = () => opname<CycleCountCheckedRow[]>("cycle-checked");

export const fetchCycleCountKategori = (days = 90) =>
  opname<CycleCountKategoriMap>("cycle-kategori", { days });

export async function saveStokOpname({
  changed,
  stokRows,
  checked = [],
}: SaveStokOpnameParams): Promise<{ count: number }> {
  const changedIds = Object.keys(changed);
  if (changedIds.length === 0 && checked.length === 0) return { count: 0 };

  const historyRows = changedIds.map((id) => {
    const isNew = isSyntheticStokId(id);
    const row = stokRows.find((r) => String(r.id) === String(id));
    const fallback = isNew ? parseSyntheticStokId(id) : null;
    const kode = row?.kode ?? fallback?.kode;
    const size = row?.size ?? fallback?.size;
    const warna = row?.warna ?? fallback?.warna;
    const vals = changed[id]!;
    const merged = {
      gudang: vals.gudang !== undefined ? vals.gudang : (row?.gudang ?? 0),
      cideng: vals.cideng !== undefined ? vals.cideng : (row?.cideng ?? 0),
      tegalgubug: vals.tegalgubug !== undefined ? vals.tegalgubug : (row?.tegalgubug ?? 0),
      ngorder: vals.ngorder !== undefined ? vals.ngorder : (row?.ngorder ?? 0),
    };
    return {
      kode,
      size,
      warna,
      before: {
        gudang: row?.gudang ?? 0,
        cideng: row?.cideng ?? 0,
        tegalgubug: row?.tegalgubug ?? 0,
        ngorder: row?.ngorder ?? 0,
      },
      after: merged,
    };
  });

  if (checked.length > 0) {
    const { error } = await supabase.rpc("save_stock_count", {
      p_rows: historyRows,
      p_checked: checked,
    });
    if (error) throw error;
  } else {
    await invokeEdgeFunction("stok-opname-crud", "save", { rows: historyRows });
  }

  await markCycleCountChecked(changed, historyRows);

  return { count: changedIds.length };
}

async function markCycleCountChecked(
  changed: SaveStokOpnameParams["changed"],
  historyRows: Array<{ kode?: string }>,
): Promise<void> {
  const checkedPairs = new Set<string>();
  Object.keys(changed).forEach((id, i) => {
    const kode = historyRows[i]?.kode;
    if (!kode) return;
    for (const loc of Object.keys(changed[id] ?? {})) {
      checkedPairs.add(`${kode}__${loc}`);
    }
  });
  if (checkedPairs.size === 0) return;
  const pairs = [...checkedPairs].map((pair) => {
    const idx = pair.lastIndexOf("__");
    return { kode: pair.slice(0, idx), location: pair.slice(idx + 2) };
  });
  try {
    await opname("mark-cycle-checked", { pairs });
  } catch (err) {
    console.warn("[saveStokOpname] gagal catat cycle_count_checked:", (err as Error).message);
  }
}

export async function planOpnameOverflow({
  kode,
  loc,
  changes,
}: PlanOpnameOverflowParams): Promise<OverflowPlan> {
  if (!changes?.length) return { overflow: false, sizes: [] };
  return opname<OverflowPlan>("plan-overflow", { kode, loc, changes });
}

export async function checkStokSemua({
  kode,
  rows,
}: CheckStokSemuaParams): Promise<CheckStokSemuaResult> {
  if (!rows?.length) return { over: [] };
  return opname<CheckStokSemuaResult>("check-semua", { kode, rows });
}

export async function fetchBukuPotongan(): Promise<BukuPotonganData> {
  const [buku, rejects] = await Promise.all([
    opname<BukuPotonganData>("buku-potongan"),
    fetchRejects(),
  ]);
  const kodes = Object.keys(rejects);
  if (kodes.length === 0) return buku;
  const { data, error } = await supabase
    .from("expected_stok")
    .select("kode, size, warna")
    .in("kode", kodes)
    .not("baseline_at", "is", null);
  if (error) throw error;
  return takeRejectsOff(
    buku,
    rejects,
    new Set((data ?? []).map((r) => bukuKey(r.kode, r.size, r.warna ?? "_"))),
  );
}

export const fetchStokOpnameCounted = () => opname<StokOpnameCountedRow[]>("counted-list");

export async function markStokOpnameCounted({
  location,
  kode,
  selisih,
}: MarkStokOpnameCountedParams): Promise<void> {
  await opname("counted-mark", { location, kode, selisih: selisih ?? null });
}

export async function resetStokOpnameCounted(location: string): Promise<void> {
  await opname("counted-reset", { location });
}

export function subscribeStokOpnameCounted(onChange: () => void): () => void {
  const channel = supabase
    .channel("stok-opname-counted")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "stok_opname_counted" },
      onChange,
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
