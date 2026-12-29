import {
  useDeletePettycashMutation,
  usePettycashAllQuery,
  useSavePettycashMutation,
} from "./queries";
import type { Pettycash, PettycashPayload } from "./schema";

export function usePettycashAll(): {
  rows: Pettycash[];
  saldo: number;
  loading: boolean;
  loadError: string | null;
} {
  const { data, isLoading, error } = usePettycashAllQuery();
  const rows = data ?? [];
  const saldoIsi = rows.filter((r) => r.jenis === "isi").reduce((s, r) => s + (r.jumlah || 0), 0);
  const saldoKeluar = rows
    .filter((r) => r.jenis === "keluar")
    .reduce((s, r) => s + (r.jumlah || 0), 0);
  return {
    rows,
    saldo: saldoIsi - saldoKeluar,
    loading: isLoading,
    loadError: error?.message ?? null,
  };
}

export function useSavePettycash() {
  const { mutateAsync } = useSavePettycashMutation();
  return (payload: PettycashPayload, editing?: Pick<Pettycash, "id"> | null) =>
    mutateAsync({ payload, editing });
}

export function useDeletePettycash() {
  const { mutateAsync } = useDeletePettycashMutation();
  return (id: string) => mutateAsync(id);
}
