import { fetchAnalyticsOverview, fetchTagihanJatuhTempo } from "../analytics/api";

export function fetchTagihanSegera(sampai: string) {
  return fetchTagihanJatuhTempo({ fromDate: "2000-01-01", toDate: sampai });
}

export async function fetchPenjualanTanggal(tanggal: string) {
  const { kpi } = await fetchAnalyticsOverview({ fromDate: tanggal, toDate: tanggal });
  return { omzet: kpi.totalRevenue, pcs: kpi.totalQty, transaksi: kpi.totalTransaksi };
}
