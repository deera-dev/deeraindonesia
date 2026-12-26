import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { StokAdjustment } from "../../shared/types";
import type { CreateKeepInput, KeepFields, KeepOrder } from "./schema";
import { localDateStr } from "./utils";

const FN = "pos-keep";

export function fetchKeepOrders(): Promise<KeepOrder[]> {
  return invokeEdgeFunction<KeepOrder[]>(FN, "list");
}

export async function createKeepOrder({
  items,
  total,
  discount = 0,
  buyerName,
  buyerHp,
  pelangganId,
  location,
  catatan,
}: CreateKeepInput): Promise<KeepOrder> {
  if (!items?.length) throw new Error("Keranjang kosong, tidak ada yang bisa di-keep.");
  return invokeEdgeFunction<KeepOrder>(FN, "create", {
    date: localDateStr(new Date()),
    items,
    total: total ?? 0,
    discount: discount ?? 0,
    buyerName,
    buyerHp,
    pelangganId,
    location: location ?? null,
    catatan,
  });
}

export async function updateKeepOrder(
  id: string,
  { items, total, discount = 0, buyerName, buyerHp, pelangganId, location }: KeepFields,
): Promise<KeepOrder> {
  if (!id) throw new Error("id keep wajib diisi.");
  if (!items?.length) throw new Error("Keranjang kosong, tidak ada yang bisa di-keep.");
  return invokeEdgeFunction<KeepOrder>(FN, "update", {
    id,
    items,
    total: total ?? 0,
    discount: discount ?? 0,
    buyerName,
    buyerHp,
    pelangganId,
    location: location ?? null,
  });
}

function requireId(id: string) {
  if (!id) throw new Error("id keep wajib diisi.");
}

export async function markKeepPaid(id: string): Promise<KeepOrder> {
  requireId(id);
  return invokeEdgeFunction<KeepOrder>(FN, "mark-paid", { id });
}

export async function cancelKeep(id: string): Promise<KeepOrder> {
  requireId(id);
  return invokeEdgeFunction<KeepOrder>(FN, "cancel", { id });
}

export async function markKeepTerkirim(
  id: string,
  { stokAdjustments }: { stokAdjustments?: StokAdjustment[] | null },
): Promise<KeepOrder> {
  requireId(id);
  return invokeEdgeFunction<KeepOrder>(FN, "mark-delivered", {
    id,
    stokAdjustments: stokAdjustments ?? [],
  });
}
