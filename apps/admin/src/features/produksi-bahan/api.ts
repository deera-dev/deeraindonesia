import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type {
  BahanItemRow,
  BahanTable,
  DeleteBahanItemArgs,
  DupeGroup,
  SaveBahanItemArgs,
  StokBahanRow,
} from "./schema";

function produksi<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-produksi", action, input);
}

export const fetchBahanItems = (table: BahanTable) =>
  produksi<BahanItemRow[]>("bahan-list", { table });

export async function saveBahanItem(args: SaveBahanItemArgs): Promise<void> {
  await produksi("bahan-save", args);
}

export const toggleLunas = (table: BahanTable, item: BahanItemRow) =>
  produksi<"lunas" | "belum">("bahan-toggle-lunas", { table, item });

export async function deleteBahanItem(args: DeleteBahanItemArgs): Promise<void> {
  await produksi("bahan-delete", args);
}

export const fetchStokBahan = () => produksi<StokBahanRow[]>("bahan-stok");

export const detectDupes = (table: BahanTable) => produksi<DupeGroup[]>("bahan-dupes", { table });

export const mergeDupeGroups = (table: BahanTable, groups: DupeGroup[]) =>
  produksi<number>("bahan-merge-dupes", { table, groups });
