import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyKoreksiStok,
  deleteProductCascade,
  fetchDikirimByKode,
  fetchKodeBelumKePasar,
  fetchKolaseByKode,
  fetchPolaBukuPotongan,
  fetchProducedByKode,
  fetchProductAchievements,
  fetchProductBadgeHistory,
  fetchProductBadgeReason,
  fetchProductBadges,
  fetchProductPriceHistory,
  fetchRejects,
  fetchReturRows,
  fetchSalesByKode,
  fetchSalesDetailByKode,
  fetchSoldQtyMap,
  fetchStokMap,
  fetchStokWarnaByKode,
  fetchStokWarnaRows,
  saveProduct,
  toggleProductDiscontinued,
} from "./api";
import type { SaveProductParams } from "./schema";

export const produkKeys = {
  stokMap: ["produk", "stok-map"],
  belumKePasar: ["produk", "belum-ke-pasar"],
  stokWarna: (kode: string) => ["produk", "stok-warna", kode],
  stokWarnaRows: (kode: string, size: string) => ["produk", "stok-warna-rows", kode, size],
  polaBukuPotongan: (kode: string) => ["produk", "pola-buku-potongan", kode],
  salesByKode: (kode: string) => ["produk", "sales", kode],
  dikirimByKode: (kode: string) => ["produk", "dikirim", kode],
  returByKode: (kode: string) => ["produk", "retur", kode],
  rejects: (kode: string) => ["produk", "rejects", kode],
  salesDetailByKode: (kode: string) => ["produk", "sales-detail", kode],
  soldQtyMap: ["produk", "sold-qty-map"],
  producedByKode: (kode: string) => ["produk", "produced", kode],
};

export function useStokMapQuery() {
  return useQuery({ queryKey: produkKeys.stokMap, queryFn: fetchStokMap });
}

export function useKodeBelumKePasarQuery() {
  return useQuery({
    queryKey: produkKeys.belumKePasar,
    queryFn: fetchKodeBelumKePasar,
    staleTime: 60_000,
  });
}

export function useStokWarnaByKodeQuery(kode: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: produkKeys.stokWarna(kode),
    queryFn: () => fetchStokWarnaByKode(kode),
    enabled: enabled && !!kode,
  });
}

export function useSalesByKodeQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.salesByKode(kode),
    queryFn: () => fetchSalesByKode(kode),
    enabled: !!kode,
  });
}

export function useReturByKodeQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.returByKode(kode),
    queryFn: () => fetchReturRows(kode),
    enabled: !!kode,
  });
}

export function useRejectsQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.rejects(kode),
    queryFn: () => fetchRejects(kode),
    enabled: !!kode,
  });
}

export function useDikirimByKodeQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.dikirimByKode(kode),
    queryFn: () => fetchDikirimByKode(kode),
    enabled: !!kode,
  });
}

export function useSalesDetailByKodeQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.salesDetailByKode(kode),
    queryFn: () => fetchSalesDetailByKode(kode),
    enabled: !!kode,
  });
}

export function useProductBadgesQuery(days = 30) {
  return useQuery({
    queryKey: ["produk", "badges", days],
    queryFn: () => fetchProductBadges(days),
    staleTime: 5 * 60_000,
  });
}

export function useKolaseByKodeQuery(enabled = true) {
  return useQuery({
    queryKey: ["produk", "kolase-by-kode"],
    queryFn: fetchKolaseByKode,
    enabled,
    staleTime: 60_000,
  });
}

export function useProductBadgeHistoryQuery(kode: string) {
  return useQuery({
    queryKey: ["produk", "badge-history", kode],
    queryFn: () => fetchProductBadgeHistory(kode),
    enabled: !!kode,
    staleTime: 60_000,
  });
}

export function useProductBadgeReasonQuery(kode: string, enabled = true) {
  return useQuery({
    queryKey: ["produk", "badge-reason", kode],
    queryFn: () => fetchProductBadgeReason(kode),
    enabled: !!kode && enabled,
    staleTime: 60_000,
  });
}

export function useProductAchievementsQuery(kode: string) {
  return useQuery({
    queryKey: ["produk", "achievements", kode],
    queryFn: () => fetchProductAchievements(kode),
    enabled: !!kode,
    staleTime: 5 * 60_000,
  });
}

export function useProductPriceHistoryQuery(kode: string) {
  return useQuery({
    queryKey: ["produk", "price-history", kode],
    queryFn: () => fetchProductPriceHistory(kode),
    enabled: !!kode,
    staleTime: 30_000,
  });
}

export function useSoldQtyMapQuery() {
  return useQuery({ queryKey: produkKeys.soldQtyMap, queryFn: fetchSoldQtyMap });
}

export function useProducedByKodeQuery(kode: string) {
  return useQuery({
    queryKey: produkKeys.producedByKode(kode),
    queryFn: () => fetchProducedByKode(kode),
    enabled: !!kode,
  });
}

function invalidateProdukQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  invalidateProducts: () => void,
) {
  invalidateProducts();
  queryClient.invalidateQueries({ queryKey: produkKeys.stokMap });
}

export function useSaveProductMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: (payload: SaveProductParams) => saveProduct(payload),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useDeleteProductCascadeMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: (kode: string) => deleteProductCascade(kode),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useToggleProductDiscontinuedMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ kode, discontinued }: { kode: string; discontinued: boolean }) =>
      toggleProductDiscontinued(kode, discontinued),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useStokWarnaRowsQuery(
  kode: string,
  size: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: produkKeys.stokWarnaRows(kode, size),
    queryFn: () => fetchStokWarnaRows(kode, size),
    enabled: enabled && !!kode && !!size,
  });
}

export function usePolaBukuPotonganQuery(kode: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: produkKeys.polaBukuPotongan(kode),
    queryFn: () => fetchPolaBukuPotongan(kode),
    enabled: enabled && !!kode,
  });
}

export function useApplyKoreksiStokMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: (payload: Parameters<typeof applyKoreksiStok>[0]) => applyKoreksiStok(payload),
    onSuccess: (_, { kode, size }) => {
      invalidateProdukQueries(queryClient, invalidateProducts);
      queryClient.invalidateQueries({ queryKey: produkKeys.stokWarna(kode) });
      queryClient.invalidateQueries({ queryKey: produkKeys.stokWarnaRows(kode, size) });
    },
  });
}
