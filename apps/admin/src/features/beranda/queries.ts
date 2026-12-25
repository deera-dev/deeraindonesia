import { useQuery } from "@tanstack/react-query";
import { fetchPenjualanTanggal, fetchTagihanSegera } from "./api";

export const berandaKeys = {
  tagihan: (sampai: string) => ["beranda", "tagihan", sampai] as const,
  penjualan: (tanggal: string) => ["beranda", "penjualan", tanggal] as const,
};

export function useTagihanSegeraQuery(sampai: string) {
  return useQuery({
    queryKey: berandaKeys.tagihan(sampai),
    queryFn: () => fetchTagihanSegera(sampai),
  });
}

export function usePenjualanTanggalQuery(tanggal: string) {
  return useQuery({
    queryKey: berandaKeys.penjualan(tanggal),
    queryFn: () => fetchPenjualanTanggal(tanggal),
  });
}
