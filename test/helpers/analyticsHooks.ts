import { vi } from "vitest";

/** What every report tab reads besides its own data. */
export const reportHooks = {
  useAnalyticsFilter: vi.fn(() => ({
    filter: { fromDate: "2024-01-01", toDate: "2024-03-31", location: null, kode: null },
    granularity: "day",
  })),
  usePiecesWithoutCost: vi.fn(() => () => 0),
  useMarketsBefore: vi.fn(() => ({})),
  useBepHarianPasar: vi.fn(() => ({})),
  useCodeReport: vi.fn(() => ({
    range: null,
    location: null,
    kpi: null,
    markets: [],
    revenueBefore: null,
    piecesWithoutCost: 0,
    loading: false,
    error: null,
    refetch: vi.fn(),
  })),
};
