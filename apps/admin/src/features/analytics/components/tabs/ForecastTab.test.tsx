import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsForecast: vi.fn(),
  leftText: (n: number) => (n > 0 ? `sisa ${n}` : "habis"),
}));

import { useAnalyticsForecast, usePiecesWithoutCost } from "../../hooks";
import ForecastTab from "./ForecastTab";

const BASE = {
  meta: {
    granularity: "week",
    historyBucketCount: 8,
    alpha: 0.3,
    lookbackPeriods: 8,
    nextPeriodeLabel: "2024-04-01",
  },
  revenueForecast: {
    history: [{ periode: "2024-03-25", value: 3000000 }],
    ma: 2800000,
    wma: 2900000,
    es: 2950000,
  },
  profitForecast: {
    history: [{ periode: "2024-03-25", value: 700000 }],
    ma: 650000,
    wma: 670000,
    es: 680000,
  },
  salesForecast: {
    history: [{ periode: "2024-03-25", value: 15 }],
    ma: 14,
    wma: 14.5,
    es: 14.8,
  },
  customerForecast: {
    history: [],
    ma: null,
    wma: null,
    es: null,
  },
  productDemandForecast: [
    {
      kode: "D-01-OSK",
      nama: "Gamis A",
      history: [{ periode: "2024-03-25", value: 10 }],
      ma: 9,
      wma: 9.5,
      es: 9.8,
    },
    { kode: "D-05-XYZ", nama: "Gamis E", history: [], ma: null, wma: null, es: null },
  ],
  restockForecast: [
    { kode: "D-01-OSK", forecastedDemandNextPeriod: 10, currentStock: 5, suggestedOrderQty: 15 },
  ],
  loading: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsForecast).mockReturnValue(BASE as never);
});

describe("ForecastTab", () => {
  it("shows skeleton loading state", () => {
    vi.mocked(useAnalyticsForecast).mockReturnValue({ ...BASE, loading: true } as never);
    const { container } = render(<ForecastTab />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState with retry when error present", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsForecast).mockReturnValue({
      ...BASE,
      error: new Error("gagal"),
      refetch,
    });
    render(<ForecastTab />);
    expect(screen.getByText("Gagal memuat Prediksi Penjualan.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("tanpa paragraf penjelasan panjang", () => {
    render(<ForecastTab />);
    expect(
      screen.queryByText(/Perkiraan penjualan ke depan berdasarkan histori transaksi/),
    ).toBeNull();
  });

  it("minggu depan ditulis dari yang terkecil sampai terbesar, dengan pembandingnya", () => {
    render(<ForecastTab />);
    expect(screen.getAllByRole("heading", { name: /kira-kira laku/ })).toHaveLength(2);
    expect(screen.getByText("2,8–3 jt")).toBeInTheDocument();
    expect(screen.getByText("Minggu 25–31 Mar 3 jt, biasanya 2,8 jt")).toBeInTheDocument();
    expect(screen.getByText("650–680 rb")).toBeInTheDocument();
    expect(screen.getByText("untung Rp 23 ribu")).toBeInTheDocument();
  });

  it("jumlah, pelanggan, dan kode terlipat di HP", () => {
    const { container } = render(<ForecastTab />);
    const folds = [...container.querySelectorAll("details")];
    expect(folds).toHaveLength(2);
    expect(folds.some((d) => d.open)).toBe(false);
    expect(screen.getByText("Jumlah dan Pelanggan per Minggu")).toBeInTheDocument();
    expect(screen.getByText(/Kode yang Bakal Laku/)).toBeInTheDocument();
  });

  it("perkiraannya dipencet: tiga cara hitungnya, tanpa istilah teknis", () => {
    const { container } = render(<ForecastTab />);
    fireEvent.click(screen.getByRole("button", { name: /^Minggu 1–7 Apr, kira-kira 2,9/ }));
    expect(screen.getByText("Rata-rata biasa")).toBeInTheDocument();
    expect(screen.getByText("Lebih lihat minggu terbaru")).toBeInTheDocument();
    expect(screen.getByText("Paling ikut perubahan")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/alpha|lookback|granularity|periode/i);
  });

  it("HPP kosong semua: untungnya belum ketahuan", () => {
    vi.mocked(usePiecesWithoutCost).mockReturnValueOnce(() => 15);
    render(<ForecastTab />);
    expect(screen.getByText("Belum ketahuan")).toBeInTheDocument();
    expect(screen.queryByText(/Tiap laku/)).toBeNull();
    expect(screen.getByText(/15 pcs yang laku belum ada HPP-nya/)).toBeInTheDocument();
  });

  it("customerForecast dengan ma/wma/es null -> menampilkan 'Data belum cukup' (BUKAN 0)", () => {
    render(<ForecastTab />);
    expect(screen.getAllByText("Data belum cukup")).toHaveLength(1);
  });

  it("kode yang bakal laku: cuma yang bisa dikira-kira", () => {
    render(<ForecastTab />);
    expect(screen.getAllByText("D-01-OSK")).toHaveLength(2);
    expect(screen.queryByText(/Gamis A/)).not.toBeInTheDocument();
  });

  it("produk tanpa histori cukup (es null) dipisah, TIDAK dirender sebagai batang 0", () => {
    render(<ForecastTab />);
    expect(screen.queryByText("D-05-XYZ")).not.toBeInTheDocument();
    expect(screen.getByText(/Data belum cukup untuk: D-05-XYZ/)).toBeInTheDocument();
  });

  it("sisa stok produk terlaris, tanpa saran nambah stok", () => {
    const { container } = render(<ForecastTab />);
    expect(screen.getByText("Sisa Stok Produk Terlaris")).toBeInTheDocument();
    expect(screen.getByText("laku sekitar 10 seminggu, sisa 5")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/restock|disarankan/i);
  });

  it("no ellipsis/truncate/overflow-hidden anywhere in rendered output", () => {
    const { container } = render(<ForecastTab />);
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });
});
