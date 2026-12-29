import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../analytics/api", () => ({
  fetchAnalyticsOverview: vi.fn(),
  fetchTagihanJatuhTempo: vi.fn(),
}));

import { fetchAnalyticsOverview, fetchTagihanJatuhTempo } from "../analytics/api";
import { fetchPenjualanTanggal, fetchTagihanSegera } from "./api";

beforeEach(() => vi.clearAllMocks());

describe("beranda api", () => {
  it("tagihan segera ikut menghitung yang sudah lewat jatuh tempo", async () => {
    vi.mocked(fetchTagihanJatuhTempo).mockResolvedValue([]);
    await fetchTagihanSegera("2026-12-31");
    expect(fetchTagihanJatuhTempo).toHaveBeenCalledWith({
      fromDate: "2000-01-01",
      toDate: "2026-12-31",
    });
  });

  it("penjualan satu tanggal diambil dari ringkasan analytics", async () => {
    vi.mocked(fetchAnalyticsOverview).mockResolvedValue({
      kpi: { totalRevenue: 500000, totalQty: 4, totalTransaksi: 2 },
    } as never);
    await expect(fetchPenjualanTanggal("2026-12-23")).resolves.toEqual({
      omzet: 500000,
      pcs: 4,
      transaksi: 2,
    });
    expect(fetchAnalyticsOverview).toHaveBeenCalledWith({
      fromDate: "2026-12-23",
      toDate: "2026-12-23",
    });
  });
});
