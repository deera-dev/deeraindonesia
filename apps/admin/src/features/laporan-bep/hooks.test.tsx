import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({
  fetchBepSources: vi.fn(async () => ({
    biayaRows: [{ lokasi: "cideng", transport_per_trip: 10, sewa_lapak_per_tahun: 0 }],
    salesRows: [{ date: "2026-01-01" }],
    hppTotals: [100, 0, 200],
    utangRows: [{ total_harga: 5 }],
  })),
  saveBiayaPasar: vi.fn(),
}));

import { useBepData } from "./hooks";

function wrapper({ children }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useBepData", () => {
  it("susun biayaMap per lokasi dan rata-rata HPP tanpa nilai nol", async () => {
    const { result } = renderHook(() => useBepData(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.biayaMap.cideng!.transport_per_trip).toBe(10);
    expect(result.current.hppRataRata).toBe(150);
    expect(result.current.salesRows).toHaveLength(1);
    expect(result.current.utangRows).toHaveLength(1);
    expect(result.current.loadError).toBeNull();
  });
});
