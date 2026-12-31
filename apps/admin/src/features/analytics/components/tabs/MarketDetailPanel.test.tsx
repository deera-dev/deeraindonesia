import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsMarketDetail: vi.fn(),
}));

import { useAnalyticsMarketDetail, useCodeReport } from "../../hooks";
import MarketDetailPanel from "./MarketDetailPanel";

const BASE = {
  revenue: 3000000,
  profit: 700000,
  qty: 15,
  customer: 5,
  produkTerlaris: [{ kode: "D-01-OSK", value: 10 }],
  trend: {
    granularity: "day",
    buckets: [
      { periode: "2024-01-01", revenue: 100000, profit: 20000, qty: 2 },
      { periode: "2024-01-02", revenue: 200000, profit: 40000, qty: 4 },
    ],
    topProductTrend: [],
    marketTrend: [],
  },
  loading: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsMarketDetail).mockReturnValue(BASE as never);
});

describe("MarketDetailPanel", () => {
  it("memanggil useAnalyticsMarketDetail dengan market yang diberikan lewat prop", () => {
    render(<MarketDetailPanel market="cideng" />);
    expect(useAnalyticsMarketDetail).toHaveBeenCalledWith("cideng");
  });

  it("shows skeleton loading state (Phase 5)", () => {
    vi.mocked(useAnalyticsMarketDetail).mockReturnValue({ ...BASE, loading: true } as never);
    const { container } = render(<MarketDetailPanel market="cideng" />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState with retry when error present (Phase 5)", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsMarketDetail).mockReturnValue({
      ...BASE,
      error: new Error("gagal"),
      refetch,
    });
    render(<MarketDetailPanel market="cideng" />);
    expect(screen.getByText("Gagal memuat rincian pasar ini.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders statistik kecil (Penjualan/Keuntungan/Jumlah Terjual/Jumlah Pelanggan)", () => {
    render(<MarketDetailPanel market="cideng" />);
    expect(screen.getByText("3 jt")).toBeInTheDocument();
    expect(screen.getByText("700 rb")).toBeInTheDocument();
    expect(screen.getByText("15 pcs")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("renders Produk Terlaris via Leaderboard (reused component)", () => {
    render(<MarketDetailPanel market="cideng" />);
    expect(screen.getByText("Kode paling laku")).toBeInTheDocument();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("10 pcs")).toBeInTheDocument();
  });

  it("grafik per hari, rinciannya muncul pas dipencet", () => {
    render(<MarketDetailPanel market="cideng" />);
    fireEvent.click(screen.getByRole("button", { name: "Selasa, 2 Jan, laku 200 rb" }));
    expect(screen.getByText("Rp 200.000")).toBeInTheDocument();
    expect(screen.getByText("4 pcs")).toBeInTheDocument();
  });

  it("kode dipencet: rinciannya buat pasar ini", () => {
    render(<MarketDetailPanel market="cideng" />);
    fireEvent.click(screen.getByRole("button", { name: /D-01-OSK/ }));
    expect(useCodeReport).toHaveBeenLastCalledWith("D-01-OSK", "cideng");
  });

  it("shows empty message when produkTerlaris kosong", () => {
    vi.mocked(useAnalyticsMarketDetail).mockReturnValue({ ...BASE, produkTerlaris: [] } as never);
    render(<MarketDetailPanel market="cideng" />);
    expect(screen.getByText(/Belum ada yang laku di sini/)).toBeInTheDocument();
  });

  it("no ellipsis/truncate/overflow-hidden anywhere in rendered output", () => {
    const { container } = render(<MarketDetailPanel market="cideng" />);
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });
});
