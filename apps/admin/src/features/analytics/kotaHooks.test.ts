import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const q = (data: unknown) => ({ data, isLoading: false, error: null, refetch: vi.fn() });

vi.mock("./queries", () => ({
  useAnalyticsOverviewQuery: vi.fn(),
  useAnalyticsTrendQuery: vi.fn(),
  useAnalyticsProductsQuery: vi.fn(),
  useAnalyticsMarketsQuery: vi.fn(),
  useAnalyticsMarketDetailQuery: vi.fn(),
  useAnalyticsCustomersQuery: vi.fn(),
  useAnalyticsAdvancedQuery: vi.fn(),
  useAnalyticsBepHarianQuery: vi.fn(),
  useAnalyticsInventoryQuery: vi.fn(),
  useAnalyticsForecastQuery: vi.fn(),
  useAnalyticsProductionQuery: vi.fn(),
  useTagihanJatuhTempoQuery: vi.fn(),
}));
vi.mock("@deera/shared/features/transfers/hooks", () => ({ usePendingTransferCount: () => 3 }));

import { useKota3d, useKotaData } from "./hooks";
import * as queries from "./queries";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(queries.useAnalyticsOverviewQuery).mockReturnValue(
    q({
      kpi: {
        totalRevenue: 50e6,
        totalProfit: 20e6,
        totalQty: 100,
        totalTransaksi: 40,
        totalCustomer: 30,
        aov: 1e6,
      },
      quickInsight: {},
      marketSummary: [{ location: "cideng", revenue: 50e6, profit: 20e6, qty: 100, customer: 30 }],
    }) as never,
  );
  vi.mocked(queries.useAnalyticsTrendQuery).mockReturnValue(
    q({
      granularity: "day",
      buckets: [{ periode: "2026-12-01", revenue: 50e6 }],
      topProductTrend: [],
      marketTrend: [],
    }) as never,
  );
  vi.mocked(queries.useAnalyticsProductsQuery).mockReturnValue(
    q({ leaderboard: { terlaris: [{ kode: "D-07", value: 12 }] } }) as never,
  );
  vi.mocked(queries.useAnalyticsInventoryQuery).mockReturnValue(q(undefined) as never);
  vi.mocked(queries.useAnalyticsCustomersQuery).mockReturnValue(q(undefined) as never);
  vi.mocked(queries.useAnalyticsProductionQuery).mockReturnValue(q(undefined) as never);
  vi.mocked(queries.useTagihanJatuhTempoQuery).mockReturnValue(q([]) as never);
  vi.mocked(queries.useAnalyticsBepHarianQuery).mockReturnValue(
    q({
      days: [{ tanggal: "2026-12-01", location: "cideng", revenue: 50e6, profit: 20e6 }],
      biaya: [{ lokasi: "cideng", transport_per_trip: 100000, sewa_lapak_per_tahun: 0 }],
    }) as never,
  );
});

describe("useKotaData", () => {
  it("menggabungkan data semua bagian Laporan dengan tren harian", () => {
    const { result } = renderHook(() => useKotaData());
    expect(queries.useAnalyticsTrendQuery).toHaveBeenCalledWith(
      expect.objectContaining({ granularity: "day" }),
    );
    expect(result.current.data.markets[0]?.label).toBe("Cideng");
    expect(result.current.data.products).toEqual([{ kode: "D-07", qty: 12 }]);
    expect(result.current.data.pendingTransfers).toBe(3);
    expect(result.current.data.markets[0]?.bep?.biayaPerHari).toBe(100000);
    expect(result.current.insights.length).toBeGreaterThan(0);
    expect(result.current.loading).toBe(false);
  });

  it("muat ulang memanggil ringkasan dan tren", () => {
    const { result } = renderHook(() => useKotaData());
    result.current.refetch();
    expect(
      vi.mocked(queries.useAnalyticsTrendQuery).mock.results[0]!.value.refetch,
    ).toHaveBeenCalled();
  });
});

describe("useKota3d", () => {
  it("membaca dan mengubah pilihan 3D", () => {
    const { result } = renderHook(() => useKota3d());
    act(() => result.current.setPaused(true));
    expect(result.current.paused).toBe(true);
  });
});
