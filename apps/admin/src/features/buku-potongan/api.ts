import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchRejects } from "../produk/api";
import type { BukuPotonganData, ExpectedStokRow } from "./schema";

export async function fetchBukuPotonganData(): Promise<BukuPotonganData> {
  const [data, rejectMap] = await Promise.all([
    invokeEdgeFunction<Omit<BukuPotonganData, "rejectMap">>("admin-stok", "buku-potongan"),
    fetchRejects(),
  ]);
  return { ...data, rejectMap };
}

export function upsertExpectedStok(rows: ExpectedStokRow[]) {
  return invokeEdgeFunction<(ExpectedStokRow & { updated_at: string })[]>(
    "admin-stok",
    "save-expected",
    { rows },
  );
}
