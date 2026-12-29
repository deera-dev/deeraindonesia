import { useQuery } from "@tanstack/react-query";
import { fetchSalesByBuyerName, fetchSalesByPelanggan } from "./api";

export const pelangganKeys = {
  salesByPelanggan: (id: string | null | undefined, nama?: string | null) =>
    ["pelanggan-pos", "sales", id, nama ?? null] as const,
  salesByBuyerName: (nama: string | null | undefined) =>
    ["pelanggan-pos", "sales-by-name", nama] as const,
};

export function useSalesByPelangganQuery(
  pelangganId: string | null | undefined,
  nama?: string | null,
) {
  return useQuery({
    queryKey: pelangganKeys.salesByPelanggan(pelangganId, nama),
    queryFn: () => fetchSalesByPelanggan(pelangganId as string, nama),
    enabled: !!pelangganId,
  });
}

export function useSalesByBuyerNameQuery(buyerName: string | null | undefined) {
  return useQuery({
    queryKey: pelangganKeys.salesByBuyerName(buyerName),
    queryFn: () => fetchSalesByBuyerName(buyerName as string),
    enabled: !!buyerName,
  });
}
