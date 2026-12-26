import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { BukuPotonganData, ExpectedStokRow } from "./schema";

export function fetchBukuPotonganData(): Promise<BukuPotonganData> {
  return invokeEdgeFunction<BukuPotonganData>("admin-stok", "buku-potongan");
}

export function upsertExpectedStok(rows: ExpectedStokRow[]) {
  return invokeEdgeFunction<(ExpectedStokRow & { updated_at: string })[]>(
    "admin-stok",
    "save-expected",
    { rows },
  );
}
