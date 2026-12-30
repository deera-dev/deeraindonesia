import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { db, type LocalPelanggan, type LocalSale } from "../../lib/db";
import { isConnectionError, isUnsentPelanggan } from "../../lib/pelangganSync";

const FN = "pos-pelanggan";

export interface PelangganInput {
  nama: string;
  no_hp?: string | null;
  alamat?: string | null;
}

export function fetchSalesByPelanggan(
  pelangganId: string,
  nama?: string | null,
): Promise<LocalSale[]> {
  return invokeEdgeFunction<LocalSale[]>(FN, "sales-by-pelanggan", { pelangganId, nama });
}

export function fetchSalesByBuyerName(buyerName: string): Promise<LocalSale[]> {
  return invokeEdgeFunction<LocalSale[]>(FN, "sales-by-buyer", { buyerName });
}

/** Saves the customer on this phone at once. The next sync, or their sale, sends it on. */
export async function addPelangganOnPhone({
  nama,
  no_hp,
  alamat,
}: PelangganInput): Promise<LocalPelanggan> {
  const now = new Date().toISOString();
  const row: LocalPelanggan = {
    id: crypto.randomUUID(),
    nama: nama.trim(),
    no_hp: no_hp?.trim() || null,
    alamat: alamat?.trim() || null,
    created_at: now,
    updated_at: now,
    sync_state: "new",
  };
  await db.pelanggan.put(row);
  return row;
}

export async function addPelanggan(input: PelangganInput): Promise<LocalPelanggan> {
  if (!navigator.onLine) return addPelangganOnPhone(input);
  const { nama, no_hp, alamat } = input;
  try {
    const saved = await invokeEdgeFunction<LocalPelanggan>(FN, "add", { nama, no_hp, alamat });
    await db.pelanggan.put(saved);
    return saved;
  } catch (err) {
    if (isConnectionError(err)) return addPelangganOnPhone(input);
    throw err;
  }
}

export async function updatePelanggan(
  id: string,
  { nama, no_hp, alamat }: PelangganInput,
): Promise<void> {
  const updated_at = new Date().toISOString();
  const changes = {
    nama: nama.trim(),
    no_hp: no_hp?.trim() || null,
    alamat: alamat?.trim() || null,
    updated_at,
  };

  if (await isUnsentPelanggan(id)) {
    await db.pelanggan.update(id, changes);
    return;
  }
  if (navigator.onLine) {
    await invokeEdgeFunction(FN, "update", { id, nama, no_hp, alamat });
  }
  await db.pelanggan.update(id, {
    ...changes,
    sync_state: navigator.onLine ? undefined : "edited",
  });
}

export async function deletePelanggan(id: string): Promise<void> {
  if (!(await isUnsentPelanggan(id))) {
    if (!navigator.onLine) {
      throw new Error("Tidak ada koneksi internet. Sambungkan internet lalu coba hapus lagi.");
    }
    await invokeEdgeFunction(FN, "delete", { id });
  }
  await db.pelanggan.delete(id);
}
