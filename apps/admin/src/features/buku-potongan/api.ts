import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
import { fetchRejects } from "../produk/api";
import type { BukuPotonganData, ExpectedStokRow } from "./schema";
import { rowKey } from "./utils";

/** The server's stock rows come without Ngorder. */
async function fetchNgorder(): Promise<Record<string, number>> {
  const { data, error } = await fetchAllRows((from, to) =>
    supabase
      .from("stok_warna")
      .select("kode, size, warna, ngorder")
      .gt("ngorder", 0)
      .order("id")
      .range(from, to),
  );
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [rowKey(r.kode, r.size, r.warna), r.ngorder]));
}

export async function fetchBukuPotonganData(): Promise<BukuPotonganData> {
  const [data, rejectMap, ngorder] = await Promise.all([
    invokeEdgeFunction<Omit<BukuPotonganData, "rejectMap">>("admin-stok", "buku-potongan"),
    fetchRejects(),
    fetchNgorder(),
  ]);
  const stokRows = data.stokRows.map((r) => ({
    ...r,
    ngorder: ngorder[rowKey(r.kode, r.size, r.warna)] ?? 0,
  }));
  return { ...data, stokRows, rejectMap };
}

export function upsertExpectedStok(rows: ExpectedStokRow[]) {
  return invokeEdgeFunction<(ExpectedStokRow & { updated_at: string })[]>(
    "admin-stok",
    "save-expected",
    { rows },
  );
}
