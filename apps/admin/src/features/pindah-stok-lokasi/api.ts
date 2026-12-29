import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { LOCATIONS } from "@deera/shared/lib/marketDay";

export interface MoveStokLokasiParams {
  fromLocation: string;
  toLocation: string;
}

export async function moveStokLokasi({ fromLocation, toLocation }: MoveStokLokasiParams) {
  if (!LOCATIONS.includes(fromLocation) || !LOCATIONS.includes(toLocation)) {
    throw new Error("Lokasi tidak valid.");
  }
  if (fromLocation === toLocation) {
    throw new Error("Lokasi asal dan tujuan tidak boleh sama.");
  }

  return invokeEdgeFunction<{ success?: boolean; total_pcs?: number } | null>(
    "admin-stok",
    "move-lokasi",
    { fromLocation, toLocation },
  );
}
