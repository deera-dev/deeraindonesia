import { type BatchStock, fetchBatchStock } from "@deera/shared/lib/batchStock";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { produkKeys } from "../produk/queries";
import {
  checkStokSemua,
  fetchAllStokWarna,
  fetchBukuPotongan,
  fetchCycleCountChecked,
  fetchCycleCountKategori,
  fetchJahitDikerjakan,
  fetchStokOpnameCounted,
  markStokOpnameCounted,
  planOpnameOverflow,
  resetStokOpnameCounted,
  saveStokOpname,
  subscribeStokOpnameCounted,
} from "./api";

export const stokOpnameKeys = {
  all: ["stok-opname", "stok-warna"],
  jahitDikerjakan: ["stok-opname", "jahit-dikerjakan"],
  bukuPotongan: ["stok-opname", "buku-potongan"],
  cycleCountChecked: ["stok-opname", "cycle-count-checked"],
  cycleCountKategori: (days: number) => ["stok-opname", "cycle-count-kategori", days],
  counted: ["stok-opname", "counted"],
  newPieces: ["stok-opname", "new-pieces"],
};

export function useStokWarnaAllQuery() {
  return useQuery({
    queryKey: stokOpnameKeys.all,
    queryFn: fetchAllStokWarna,
  });
}

/** New production in Gudang that nobody checked yet. */
export function useNewPiecesQuery() {
  return useQuery({ queryKey: stokOpnameKeys.newPieces, queryFn: () => fetchBatchStock() });
}

export function useRefreshNewPieces(): () => Promise<BatchStock[]> {
  const queryClient = useQueryClient();
  return async () => {
    const before = queryClient.getQueryData(stokOpnameKeys.newPieces);
    const now = await queryClient.fetchQuery({
      queryKey: stokOpnameKeys.newPieces,
      queryFn: () => fetchBatchStock(),
      staleTime: 0,
    });
    if (now !== before) queryClient.invalidateQueries({ queryKey: stokOpnameKeys.all });
    return now;
  };
}

export function useJahitDikerjakanQuery() {
  return useQuery({
    queryKey: stokOpnameKeys.jahitDikerjakan,
    queryFn: fetchJahitDikerjakan,
  });
}

export function useBukuPotonganQuery() {
  return useQuery({ queryKey: stokOpnameKeys.bukuPotongan, queryFn: fetchBukuPotongan });
}

export function useSaveStokOpnameMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: Parameters<typeof saveStokOpname>[0]) => saveStokOpname(vars),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stokOpnameKeys.all });
      queryClient.invalidateQueries({ queryKey: stokOpnameKeys.newPieces });
      // BUG FIX (November 2026) — laporan admin: "Stok & Penjualan" (angka
      // ringkasan per lokasi) di ProductDetailModal masih nampilin angka
      // LAMA setelah Stok Opname disimpan (mis. Gudang 22, padahal "Stok
      // per Warna" di bawahnya — hasil query lain, selalu fresh tiap modal
      // dibuka — sudah benar nunjukin Gudang cuma 1). Root cause: mutation
      // ini cuma invalidate cache fitur stok-opname sendiri
      // (stokOpnameKeys.all) — cache fitur produk (produkKeys.stokMap,
      // dipakai AdminPage & diteruskan sbg prop ke ProductCard/
      // ProductDetailModal) tidak pernah diberitahu, jadi tetap nunjukin
      // snapshot stok_warna dari SEBELUM opname sampai admin refresh
      // manual/navigasi ulang. stok_warna adalah tabel yang sama, jadi
      // kedua fitur perlu di-invalidate bareng.
      queryClient.invalidateQueries({ queryKey: produkKeys.stokMap });
      queryClient.invalidateQueries({ queryKey: ["produk", "stok-warna"] });
      queryClient.invalidateQueries({ queryKey: stokOpnameKeys.cycleCountChecked });
    },
  });
}

export function useCycleCountCheckedQuery() {
  return useQuery({ queryKey: stokOpnameKeys.cycleCountChecked, queryFn: fetchCycleCountChecked });
}

export function useCycleCountKategoriQuery(days = 90) {
  return useQuery({
    queryKey: stokOpnameKeys.cycleCountKategori(days),
    queryFn: () => fetchCycleCountKategori(days),
  });
}

export function usePlanOpnameOverflowMutation() {
  return useMutation({ mutationFn: planOpnameOverflow });
}

export function useCheckStokSemuaMutation() {
  return useMutation({ mutationFn: checkStokSemua });
}

export function useStokOpnameCountedQuery() {
  return useQuery({ queryKey: stokOpnameKeys.counted, queryFn: fetchStokOpnameCounted });
}

export function useMarkStokOpnameCountedMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markStokOpnameCounted,
    onSuccess: () => qc.invalidateQueries({ queryKey: stokOpnameKeys.counted }),
  });
}

export function useResetStokOpnameCountedMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resetStokOpnameCounted,
    onSuccess: () => qc.invalidateQueries({ queryKey: stokOpnameKeys.counted }),
  });
}

export function useStokOpnameCountedRealtime() {
  const qc = useQueryClient();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeStokOpnameCounted(() => {
      clearTimeout(timer);
      timer = setTimeout(() => qc.invalidateQueries({ queryKey: stokOpnameKeys.counted }), 400);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [qc]);
}
