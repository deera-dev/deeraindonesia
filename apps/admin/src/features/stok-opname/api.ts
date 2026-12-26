import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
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
import { isSyntheticStokId, parseSyntheticStokId } from "./utils";

export async function fetchAllStokWarna(): Promise<StokWarnaRow[]> {
  const { data } = await fetchAllRows<StokWarnaRow>((from, to) =>
    supabase.from("stok_warna").select("*").order("id").range(from, to),
  );
  return data;
}

export async function fetchJahitDikerjakan(): Promise<JahitDikerjakanRow[]> {
  const { data, error } = await supabase.from("v_jahit_dikerjakan").select("*");
  if (error) throw error;
  return data ?? [];
}

export async function fetchCycleCountChecked(): Promise<CycleCountCheckedRow[]> {
  const { data, error } = await supabase.from("cycle_count_checked").select("*");
  if (error) throw error;
  return data ?? [];
}

export async function fetchCycleCountKategori(days = 90): Promise<CycleCountKategoriMap> {
  const { data, error } = await supabase.rpc("get_cycle_count_kategori", { p_days: days });
  if (error) throw error;
  return data ?? {};
}

export async function saveStokOpname({
  changed,
  stokRows,
}: SaveStokOpnameParams): Promise<{ count: number }> {
  const changedIds = Object.keys(changed);
  if (changedIds.length === 0) return { count: 0 };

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

  await invokeEdgeFunction("stok-opname-crud", "save", { rows: historyRows });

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
  const now = new Date().toISOString();
  const rows = [...checkedPairs].map((pair) => {
    const idx = pair.lastIndexOf("__");
    return { kode: pair.slice(0, idx), location: pair.slice(idx + 2), checked_at: now };
  });
  const { error } = await supabase
    .from("cycle_count_checked")
    .upsert(rows, { onConflict: "kode,location" });
  if (error) console.warn("[saveStokOpname] gagal catat cycle_count_checked:", error.message);
}

export async function planOpnameOverflow({
  kode,
  loc,
  changes,
}: PlanOpnameOverflowParams): Promise<OverflowPlan> {
  if (!changes?.length) return { overflow: false, sizes: [] };
  const { data, error } = await supabase.rpc("plan_opname_overflow", {
    p_kode: kode,
    p_loc: loc,
    p_changes: changes,
  });
  if (error) throw error;
  return data ?? { overflow: false, sizes: [] };
}

export async function checkStokSemua({
  kode,
  rows,
}: CheckStokSemuaParams): Promise<CheckStokSemuaResult> {
  if (!rows?.length) return { over: [] };
  const { data, error } = await supabase.rpc("check_stok_semua", { p_kode: kode, p_rows: rows });
  if (error) throw error;
  return data ?? { over: [] };
}

export async function fetchBukuPotongan(): Promise<BukuPotonganData> {
  const { data, error } = await supabase.rpc("get_buku_potongan");
  if (error) throw error;
  return data ?? { rows: {}, sizes: {}, kodes: {} };
}

export async function fetchStokOpnameCounted(): Promise<StokOpnameCountedRow[]> {
  const { data, error } = await supabase
    .from("stok_opname_counted")
    .select("location, kode, selisih, checked_at");
  if (error) throw error;
  return data ?? [];
}

export async function markStokOpnameCounted({
  location,
  kode,
  selisih,
  email,
  name,
}: MarkStokOpnameCountedParams): Promise<void> {
  const { error } = await supabase.from("stok_opname_counted").upsert(
    {
      location,
      kode,
      selisih: selisih ?? null,
      checked_by_email: email ?? null,
      checked_by_name: name ?? null,
      checked_at: new Date().toISOString(),
    },
    { onConflict: "location,kode" },
  );
  if (error) throw error;
}

export async function resetStokOpnameCounted(location: string): Promise<void> {
  const { error } = await supabase.from("stok_opname_counted").delete().eq("location", location);
  if (error) throw error;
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
