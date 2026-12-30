import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("recharts", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children, width = 600, height = 300 }) => (
      <div style={{ width, height }}>{React.cloneElement(children, { width, height })}</div>
    ),
  };
});

vi.mock("../../hooks", () => ({
  useAnalyticsForecast: vi.fn(),
  leftText: (n: number) => (n > 0 ? `sisa ${n}` : "habis"),
}));

import { useAnalyticsForecast } from "../../hooks";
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

  it("says which week the forecast is for and what one point is, without technical words", () => {
    const { container } = render(<ForecastTab />);
    expect(screen.getByText(/seminggu, dari 01 Apr 2024 sampai\s+07 Apr 2024/)).toBeInTheDocument();
    expect(screen.getByText(/Tiap titik\s+di grafik satu minggu penuh/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/periode|alpha|lookback|granularity|histori/i);
  });

  it("counts only the weeks that exist, and shows rupiah without decimals", () => {
    vi.mocked(useAnalyticsForecast).mockReturnValue({
      ...BASE,
      revenueForecast: { ...BASE.revenueForecast, wma: 95718666.667, es: 89880230.5 },
    } as never);
    render(<ForecastTab />);
    expect(screen.getAllByText("rata-rata 1 minggu terakhir").length).toBeGreaterThan(0);
    expect(screen.getByText("Rp 95.718.667")).toBeInTheDocument();
    expect(screen.getByText("Rp 89.880.231")).toBeInTheDocument();
  });

  it("tanpa paragraf penjelasan panjang", () => {
    render(<ForecastTab />);
    expect(
      screen.queryByText(/Perkiraan penjualan ke depan berdasarkan histori transaksi/),
    ).toBeNull();
  });

  it("renders Prediksi Penjualan (Rupiah) dan Prediksi Keuntungan terbuka langsung (tidak collapsed)", () => {
    render(<ForecastTab />);
    expect(
      screen.getByRole("heading", { name: "Prediksi Penjualan (Rupiah)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Prediksi Keuntungan" })).toBeInTheDocument();
  });

  it("Prediksi Jumlah Terjual & Pelanggan dan Prediksi Permintaan per Produk collapsed by default", () => {
    const { container } = render(<ForecastTab />);
    const detailsEls = container.querySelectorAll("details");
    expect(detailsEls.length).toBe(2);
    detailsEls.forEach((d) => expect(d.open).toBe(false));
    expect(screen.getByText("Prediksi Jumlah Terjual & Pelanggan")).toBeInTheDocument();
    expect(screen.getByText("Prediksi Permintaan per Produk")).toBeInTheDocument();
  });

  it("renders 3 kartu perkiraan (Perkiraan Stabil/Menyesuaikan/Tren Terbaru) untuk tiap-tiap 4 section forecast", () => {
    render(<ForecastTab />);
    expect(screen.getAllByText("Stabil").length).toBe(4);
    expect(screen.getAllByText("Menyesuaikan").length).toBe(4);
    expect(screen.getAllByText("Tren Terbaru").length).toBe(4);
  });

  it("customerForecast dengan ma/wma/es null -> menampilkan 'Data belum cukup' (BUKAN 0)", () => {
    render(<ForecastTab />);
    expect(screen.getAllByText("Data belum cukup").length).toBeGreaterThanOrEqual(3);
  });

  it("renders Prediksi Permintaan per Produk — produk dengan forecast valid tampil di BarList", () => {
    render(<ForecastTab />);
    expect(screen.getByText("Prediksi Permintaan per Produk")).toBeInTheDocument();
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
