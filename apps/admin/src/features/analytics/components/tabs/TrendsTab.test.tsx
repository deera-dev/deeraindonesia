import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsTrend: vi.fn(),
}));

import { useAnalyticsFilter, useAnalyticsTrend, usePiecesWithoutCost } from "../../hooks";
import TrendsTab from "./TrendsTab";

const setGranularity = vi.fn();
const filter = { fromDate: "2024-01-01", toDate: "2024-01-31", location: null, kode: null };
const setUp = (granularity: string, buckets?: object[]) => {
  vi.mocked(useAnalyticsFilter).mockReturnValue({ filter, granularity, setGranularity } as never);
  if (buckets) vi.mocked(useAnalyticsTrend).mockReturnValue({ buckets, loading: false } as never);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePiecesWithoutCost).mockReturnValue(() => 0);
  setUp("day");
  vi.mocked(useAnalyticsTrend).mockReturnValue({
    buckets: [
      { periode: "2024-01-01", revenue: 100000, profit: 20000, qty: 2 },
      { periode: "2024-01-02", revenue: 200000, profit: 40000, qty: 4 },
    ],
    loading: false,
  } as never);
});

describe("TrendsTab", () => {
  it("renders granularity switcher with 4 options", () => {
    render(<TrendsTab />);
    expect(screen.getByText("Harian")).toBeInTheDocument();
    expect(screen.getByText("Mingguan")).toBeInTheDocument();
    expect(screen.getByText("Bulanan")).toBeInTheDocument();
    expect(screen.getByText("Tahunan")).toBeInTheDocument();
  });

  it("clicking a granularity option calls setGranularity", () => {
    render(<TrendsTab />);
    fireEvent.click(screen.getByText("Bulanan"));
    expect(setGranularity).toHaveBeenCalledWith("month");
  });

  it("shows skeleton loading state (Phase 5)", () => {
    vi.mocked(useAnalyticsTrend).mockReturnValue({ buckets: [], loading: true } as never);
    const { container } = render(<TrendsTab />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState with retry when error present (Phase 5)", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsTrend).mockReturnValue({
      buckets: [],
      loading: false,
      error: new Error("gagal"),
      refetch,
    } as never);
    render(<TrendsTab />);
    expect(screen.getByText("Gagal memuat Tren Penjualan.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("granularity buttons expose aria-pressed reflecting active state (Phase 5)", () => {
    render(<TrendsTab />);
    expect(screen.getByText("Harian")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Mingguan")).toHaveAttribute("aria-pressed", "false");
  });

  it("active granularity button has highlighted style", () => {
    setUp("week");
    render(<TrendsTab />);
    expect(screen.getByText("Mingguan").className).toContain("bg-aurum-accent");
  });

  it("total di atas sama dengan jumlah batangnya, pcs di grafik sendiri", () => {
    render(<TrendsTab />);
    expect(screen.getByText("300 rb")).toBeInTheDocument();
    expect(screen.getByText("Untung 60 rb dari 6 pcs")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Penjualan dan untung" }).children).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Jumlah yang laku" }).children).toHaveLength(2);
  });

  it("minggu dipencet: laku, untung, pcs, dan naik turunnya, terus bisa ditutup", () => {
    setUp("week", [
      { periode: "2024-01-01", revenue: 40_000_000, profit: 10_000_000, qty: 200 },
      { periode: "2024-01-08", revenue: 50_000_000, profit: 12_000_000, qty: 250 },
    ]);
    render(<TrendsTab />);
    fireEvent.click(screen.getByRole("button", { name: "8–14 Jan, laku 50 jt" }));
    expect(screen.getByText("naik 25% dari minggu sebelumnya")).toBeInTheDocument();
    expect(screen.getByText("Rp 50.000.000")).toBeInTheDocument();
    expect(screen.getByText("Rp 12.000.000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sebelumnya" }));
    expect(screen.getByText("Rp 40.000.000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup rincian" }));
    expect(screen.queryByText("Rp 40.000.000")).toBeNull();
  });

  it("minggu tanpa penjualan tetap kelihatan, minggu yang kepotong nggak dibandingin", () => {
    setUp("week", [
      { periode: "2024-01-08", revenue: 40_000_000, profit: 10_000_000, qty: 200 },
      { periode: "2024-01-22", revenue: 50_000_000, profit: 12_000_000, qty: 250 },
      { periode: "2024-01-29", revenue: 5_000_000, profit: 1_000_000, qty: 20 },
    ]);
    render(<TrendsTab />);
    expect(screen.getByRole("button", { name: /^15–21 Jan, laku Rp 0/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^29 Jan–4 Feb, laku/ }));
    expect(screen.getByText("Belum satu minggu penuh.")).toBeInTheDocument();
    expect(screen.queryByText(/dari minggu sebelumnya/)).toBeNull();
  });

  it("rugi ditulis rugi", () => {
    setUp("day", [{ periode: "2024-01-01", revenue: 100000, profit: -20000, qty: 2 }]);
    render(<TrendsTab />);
    expect(screen.getByText("Rugi 20 rb dari 2 pcs")).toBeInTheDocument();
  });

  it("HPP kosong: untungnya dibilang belum ketahuan", () => {
    vi.mocked(usePiecesWithoutCost).mockReturnValue(() => 2);
    setUp("day", [{ periode: "2024-01-01", revenue: 100000, profit: 100000, qty: 2 }]);
    render(<TrendsTab />);
    expect(screen.getByText(/Untungnya belum ketahuan/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Pencet batangnya buat lihat rincian"));
    expect(screen.getByText("Belum ketahuan")).toBeInTheDocument();
  });

  it("belum ada penjualan", () => {
    setUp("day", []);
    render(<TrendsTab />);
    expect(screen.getByText("Belum ada")).toBeInTheDocument();
  });
});
