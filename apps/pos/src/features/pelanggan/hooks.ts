import { useCallback, useEffect, useState } from "react";
import { db, type LocalPelanggan } from "../../lib/db";
import { syncPelanggan } from "../../lib/sync";
import { useSalesByBuyerNameQuery, useSalesByPelangganQuery } from "./queries";

export type { PelangganInput } from "./api";
export { addPelanggan, addPelangganOnPhone, deletePelanggan, updatePelanggan } from "./api";

export function useSalesByPelanggan(pelangganId: string | null | undefined, nama?: string | null) {
  const { data, isLoading, error, refetch } = useSalesByPelangganQuery(pelangganId, nama);
  return { sales: data ?? [], loading: isLoading, error, reload: refetch };
}

export function useSalesByBuyerName(buyerName: string | null | undefined) {
  const { data, isLoading, error, refetch } = useSalesByBuyerNameQuery(buyerName);
  return { sales: data ?? [], loading: isLoading, error, reload: refetch };
}

export function usePelanggan() {
  const [pelanggan, setPelanggan] = useState<LocalPelanggan[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const local = await db.pelanggan.orderBy("nama").toArray();
    setPelanggan(local);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    if (navigator.onLine) {
      syncPelanggan()
        .then(() => load())
        .catch(() => {});
    }
  }, [load]);

  return { pelanggan, loading, reload: load };
}

export async function findPelangganByNama(nama: string): Promise<LocalPelanggan[]> {
  const wanted = nama.trim().toLowerCase();
  return db.pelanggan.filter((p) => p.nama.trim().toLowerCase() === wanted).toArray();
}

export async function searchPelanggan(query: string): Promise<LocalPelanggan[]> {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  return db.pelanggan
    .filter((p) => p.nama.toLowerCase().includes(q) || (p.no_hp ?? "").includes(q))
    .limit(8)
    .toArray();
}
