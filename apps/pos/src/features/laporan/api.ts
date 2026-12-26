import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";

const FN = "pos-laporan";

type Source<T = any> = { data: T[] | null; error: string | null };

interface BepSources {
  biaya: Source;
  sales: Source;
  hpp: Source;
  pembelian: Source;
  pinjam: Source;
}

export async function fetchBepSources() {
  const s = await invokeEdgeFunction<BepSources>(FN, "bep-sources");
  return [s.biaya, s.sales, s.hpp, s.pembelian, s.pinjam] as const;
}

export async function upsertBiayaPasar(payload: {
  lokasi: string;
  transport_per_trip: number;
  sewa_lapak_per_tahun: number;
}) {
  await invokeEdgeFunction(FN, "save-biaya-pasar", payload);
}

export async function fetchPasarHistorySales(since: string, today: string) {
  try {
    return await invokeEdgeFunction<unknown[]>(FN, "pasar-history", { since, today });
  } catch (err) {
    console.error("[pos-laporan] pasar-history:", err);
    return null;
  }
}
