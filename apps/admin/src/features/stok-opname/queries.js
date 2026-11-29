import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchAllStokWarna,
  fetchJahitDikerjakan,
  saveStokOpname,
  planOpnameOverflow,
  checkStokSemua,
  fetchBukuPotongan,
  fetchCycleCountChecked,
  fetchCycleCountKategori,
  fetchStokOpnameCounted,
  markStokOpnameCounted,
  resetStokOpnameCounted,
  subscribeStokOpnameCounted,
} from "./api";
import { produkKeys } from "../produk/queries";

export const stokOpnameKeys = {
  all: ["stok-opname", "stok-warna"],
  jahitDikerjakan: ["stok-opname", "jahit-dikerjakan"],
  bukuPotongan: ["stok-opname", "buku-potongan"],
  cycleCountChecked: ["stok-opname", "cycle-count-checked"],
  cycleCountKategori: (days) => ["stok-opname", "cycle-count-kategori", days],
  counted: ["stok-opname", "counted"],
};

export function useStokWarnaAllQuery() {
  return useQuery({
    queryKey: stokOpnameKeys.all,
    queryFn: fetchAllStokWarna,
  });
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
    mutationFn: (vars) => saveStokOpname(vars),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stokOpnameKeys.all });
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

// Admin: "saya mau semua akun sync, jadi progressnya sama, jadi ga ada
// yang saling tiban" — tanpa ini, device lain baru lihat progress terbaru
// setelah refetch manual (ganti tab, dsb). Debounce 400ms spt
// useNgorderRealtime (ngorder/queries.js) supaya banyak event beruntun
// (mis. setelah "Mulai sesi baru") tidak membanjiri invalidate.
export function useStokOpnameCountedRealtime() {
  const qc = useQueryClient();
  useEffect(() => {
    let timer = null;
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
