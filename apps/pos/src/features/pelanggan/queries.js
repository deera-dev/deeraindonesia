import { useQuery } from "@tanstack/react-query";
import { fetchSalesByBuyerName, fetchSalesByPelanggan } from "./api";

export const pelangganKeys = {
  salesByPelanggan: (id, nama) => ["pelanggan-pos", "sales", id, nama ?? null],
  salesByBuyerName: (nama) => ["pelanggan-pos", "sales-by-name", nama],
};

export function useSalesByPelangganQuery(pelangganId, nama) {
  return useQuery({
    queryKey: pelangganKeys.salesByPelanggan(pelangganId, nama),
    queryFn: () => fetchSalesByPelanggan(pelangganId, nama),
    enabled: !!pelangganId,
  });
}

export function useSalesByBuyerNameQuery(buyerName) {
  return useQuery({
    queryKey: pelangganKeys.salesByBuyerName(buyerName),
    queryFn: () => fetchSalesByBuyerName(buyerName),
    enabled: !!buyerName,
  });
}
