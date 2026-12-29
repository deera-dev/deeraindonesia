import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { Pengiriman, PengirimanFormPayload } from "./schema";

export async function fetchPengiriman(
  dateFrom: string | null = null,
  dateTo: string | null = null,
): Promise<Pengiriman[]> {
  const data = await invokeEdgeFunction<Pengiriman[] | null>("admin-stok", "pengiriman-list", {
    dateFrom,
    dateTo,
  });
  return data ?? [];
}

export function createPengiriman(payload: PengirimanFormPayload): Promise<Pengiriman> {
  return invokeEdgeFunction<Pengiriman>("admin-stok", "pengiriman-create", payload);
}

export function updatePengiriman(
  pengiriman: { id: string },
  payload: PengirimanFormPayload,
): Promise<Pengiriman> {
  return invokeEdgeFunction<Pengiriman>("admin-stok", "pengiriman-update", {
    ...payload,
    id: pengiriman.id,
  });
}

export async function deletePengiriman(pengiriman: { id: string }): Promise<void> {
  await invokeEdgeFunction("admin-stok", "pengiriman-delete", { id: pengiriman.id });
}
