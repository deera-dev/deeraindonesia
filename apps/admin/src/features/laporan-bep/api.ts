import type { BepSaleRow, UtangRow } from "@deera/shared/lib/bepUtils";
import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { BiayaRow } from "./utils";

export interface BiayaPasarPayload {
  lokasi: string;
  transport_per_trip: number;
  sewa_lapak_per_tahun: number;
  updated_at: string;
}

export interface BepSources {
  biayaRows: BiayaRow[];
  salesRows: BepSaleRow[];
  hppTotals: number[];
  utangRows: UtangRow[];
}

export function fetchBepSources(): Promise<BepSources> {
  return invokeEdgeFunction<BepSources>("admin-laporan", "bep-sources");
}

export async function saveBiayaPasar(payloads: BiayaPasarPayload[]): Promise<void> {
  await invokeEdgeFunction("admin-laporan", "bep-save-biaya", { payloads });
}
