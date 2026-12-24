import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import {
  fetchStokMap,
  fetchStokWarnaByKode,
  fetchSalesByKode,
  fetchDikirimByKode,
  fetchSalesDetailByKode,
  fetchSoldQtyMap,
  fetchKodeBelumKePasar,
  fetchKolaseByKode,
  fetchProductBadges, fetchProductBadgeHistory, fetchProductBadgeReason, fetchProductAchievements, fetchProductPriceHistory,
  fetchProducedByKode,
  saveProduct,
  deleteProductCascade,
  toggleProductDiscontinued,
  fetchStokWarnaRows,
  fetchReturRows,
  fetchPolaBukuPotongan,
  applyKoreksiStok,
} from "./api";

export const produkKeys = {
  stokMap: ["produk", "stok-map"],
  belumKePasar: ["produk", "belum-ke-pasar"],
  stokWarna: (kode) => ["produk", "stok-warna", kode],
  stokWarnaRows: (kode, size) => ["produk", "stok-warna-rows", kode, size],
  polaBukuPotongan: (kode) => ["produk", "pola-buku-potongan", kode],
  salesByKode: (kode) => ["produk", "sales", kode],
  dikirimByKode: (kode) => ["produk", "dikirim", kode],
  returByKode: (kode) => ["produk", "retur", kode],
  salesDetailByKode: (kode) => ["produk", "sales-detail", kode],
  soldQtyMap: ["produk", "sold-qty-map"],
  producedByKode: (kode) => ["produk", "produced", kode],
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

export function useStokWarnaByKodeQuery(kode, { enabled = true } = {}) {
  return useQuery({
    queryKey: produkKeys.stokWarna(kode),
    queryFn: () => fetchStokWarnaByKode(kode),
    enabled: enabled && !!kode,
  });
}

export function useSalesByKodeQuery(kode) {
  return useQuery({
    queryKey: produkKeys.salesByKode(kode),
    queryFn: () => fetchSalesByKode(kode),
    enabled: !!kode,
  });
}

export function useReturByKodeQuery(kode) {
  return useQuery({
    queryKey: produkKeys.returByKode(kode),
    queryFn: () => fetchReturRows(kode),
    enabled: !!kode,
  });
}

export function useDikirimByKodeQuery(kode) {
  return useQuery({
    queryKey: produkKeys.dikirimByKode(kode),
    queryFn: () => fetchDikirimByKode(kode),
    enabled: !!kode,
  });
}

export function useSalesDetailByKodeQuery(kode) {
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
    staleTime: 60_000,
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

export function useProductBadgeHistoryQuery(kode) {
  return useQuery({
    queryKey: ["produk", "badge-history", kode],
    queryFn: () => fetchProductBadgeHistory(kode),
    enabled: !!kode,
    staleTime: 60_000,
  });
}

export function useProductBadgeReasonQuery(kode, enabled = true) {
  return useQuery({
    queryKey: ["produk", "badge-reason", kode],
    queryFn: () => fetchProductBadgeReason(kode),
    enabled: !!kode && enabled,
    staleTime: 60_000,
  });
}

export function useProductAchievementsQuery(kode) {
  return useQuery({
    queryKey: ["produk", "achievements", kode],
    queryFn: () => fetchProductAchievements(kode),
    enabled: !!kode,
    staleTime: 5 * 60_000,
  });
}

export function useProductPriceHistoryQuery(kode) {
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

export function useProducedByKodeQuery(kode) {
  return useQuery({
    queryKey: produkKeys.producedByKode(kode),
    queryFn: () => fetchProducedByKode(kode),
    enabled: !!kode,
  });
}

function invalidateProdukQueries(queryClient, invalidateProducts) {
  invalidateProducts();
  queryClient.invalidateQueries({ queryKey: produkKeys.stokMap });
}

export function useSaveProductMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: (payload) => saveProduct(payload),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useDeleteProductCascadeMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: (kode) => deleteProductCascade(kode),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useToggleProductDiscontinuedMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ kode, discontinued, productMeta }) =>
      toggleProductDiscontinued(kode, discontinued, productMeta),
    onSuccess: () => invalidateProdukQueries(queryClient, invalidateProducts),
  });
}

export function useStokWarnaRowsQuery(kode, size, { enabled = true } = {}) {
  return useQuery({
    queryKey: produkKeys.stokWarnaRows(kode, size),
    queryFn: () => fetchStokWarnaRows(kode, size),
    enabled: enabled && !!kode && !!size,
  });
}

export function usePolaBukuPotonganQuery(kode, { enabled = true } = {}) {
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
    mutationFn: (payload) => applyKoreksiStok(payload),
    onSuccess: (_, { kode, size }) => {
      invalidateProdukQueries(queryClient, invalidateProducts);
      queryClient.invalidateQueries({ queryKey: produkKeys.stokWarna(kode) });
      queryClient.invalidateQueries({ queryKey: produkKeys.stokWarnaRows(kode, size) });
    },
  });
}
