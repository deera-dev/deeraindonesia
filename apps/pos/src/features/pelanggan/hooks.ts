import { useCallback, useEffect, useMemo, useState } from "react";
import { db, type LocalPelanggan, type LocalSale } from "../../lib/db";
import { syncPelanggan } from "../../lib/sync";
import { buildReturView, sameBuyer, uniqueSales } from "../../shared/lib/returUtils";
import { effectiveQty } from "../../shared/lib/salesUtils";
import { fetchSalesByBuyerName, fetchSalesByPelanggan } from "./api";
import { useSalesByBuyerNameQuery, useSalesByPelangganQuery } from "./queries";

export type { PelangganInput } from "./api";
export { addPelanggan, addPelangganOnPhone, deletePelanggan, updatePelanggan } from "./api";

type SalesQuery = Pick<
  ReturnType<typeof useSalesByBuyerNameQuery>,
  "data" | "isLoading" | "error" | "refetch"
>;

/** Adds what this phone has not sent yet, so a return waiting for a signal is not offered again. */
function useWithUnsent(
  { data, isLoading, error, refetch }: SalesQuery,
  pelangganId: string | null | undefined,
  nama: string | null | undefined,
) {
  const [unsent, setUnsent] = useState<LocalSale[]>([]);
  const loadUnsent = useCallback(async () => {
    const buyer = { pelanggan_id: pelangganId, buyer_name: nama };
    const waiting = db.sales.where("status").anyOf(["pending", "error"]);
    setUnsent(await waiting.filter((s) => sameBuyer(s, buyer)).toArray());
  }, [pelangganId, nama]);
  useEffect(() => {
    loadUnsent().catch(() => {});
  }, [loadUnsent]);

  const sales = useMemo(() => {
    if (!data || unsent.length === 0) return data ?? [];
    return uniqueSales([...data, ...unsent]).sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  }, [data, unsent]);
  async function reload() {
    await loadUnsent().catch(() => {});
    await refetch();
  }
  return { sales, loading: isLoading, error, reload };
}

export function useSalesByPelanggan(pelangganId: string | null | undefined, nama?: string | null) {
  return useWithUnsent(useSalesByPelangganQuery(pelangganId, nama), pelangganId, nama);
}

export function useSalesByBuyerName(buyerName: string | null | undefined) {
  return useWithUnsent(useSalesByBuyerNameQuery(buyerName), null, buyerName);
}

const BUYER_SALES_MS = 8000;

async function fetchBuyerSales({ pelanggan_id: id, buyer_name: name }: LocalSale) {
  if (!navigator.onLine) return null;
  const timeout = new Promise<null>((resolve) => setTimeout(resolve, BUYER_SALES_MS, null));
  const answer = id ? fetchSalesByPelanggan(id, name) : fetchSalesByBuyerName(name as string);
  return Promise.race([answer.catch(() => null), timeout]);
}

/** The buyer's sales that still hold pieces to return, earlier returns taken off, newest first. */
export async function loadReturnableSales(
  shown: LocalSale,
): Promise<{ sales: LocalSale[]; isLocalOnly: boolean }> {
  // Sending an offline buyer can give their sales another customer id while the page is open.
  const current = typeof shown.id === "number" ? await db.sales.get(shown.id) : undefined;
  const sale = current ?? shown;
  const mine = await db.sales.filter((s) => sameBuyer(s, sale)).toArray();
  const remote = await fetchBuyerSales(sale);
  const local = remote ? mine.filter((s) => !s.supabase_id) : mine;
  const all = uniqueSales([...(remote ?? []), ...local]);
  const { viewOf } = buildReturView(all);
  const sales = all
    .filter((s) => s.type !== "retur")
    .map((s) => viewOf(s))
    .filter((s) => (s.items ?? []).some((item) => effectiveQty(item) > 0))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { sales, isLocalOnly: !remote };
}

export function useReturnableSales(sale: LocalSale) {
  const [state, setState] = useState<Awaited<ReturnType<typeof loadReturnableSales>> | null>(null);
  useEffect(() => {
    let isCurrent = true;
    loadReturnableSales(sale)
      .catch(() => ({ sales: [], isLocalOnly: true }))
      .then((found) => isCurrent && setState(found));
    return () => {
      isCurrent = false;
    };
  }, [sale]);
  return {
    sales: state?.sales ?? [],
    isLocalOnly: state?.isLocalOnly ?? false,
    loading: !state,
  };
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
