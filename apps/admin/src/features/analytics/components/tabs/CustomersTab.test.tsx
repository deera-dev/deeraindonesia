import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsCustomers: vi.fn(),
}));

import { useAnalyticsCustomers } from "../../hooks";
import CustomersTab from "./CustomersTab";

const BASE = {
  leaderboard: {
    revenueTertinggi: [{ pelangganId: "p1", nama: "BUDI", value: 3000000 }],
    profitTertinggi: [{ pelangganId: "p1", nama: "BUDI", value: 700000 }],
    qtyTerbanyak: [{ pelangganId: "p1", nama: "BUDI", value: 15 }],
  },
  insight: {
    customerBaru: 2,
    repeatCustomer: 5,
    avgOrder: 500000,
    ltv: 4000000,
    anonymousTransactionCount: 3,
    anonymousRevenue: 900000,
  },
  ranking: [
    {
      pelangganId: "p1",
      nama: "BUDI",
      revenue: 3000000,
      profit: 700000,
      qty: 15,
      jumlahTransaksi: 4,
    },
    {
      pelangganId: "p2",
      nama: "SITI",
      revenue: 2000000,
      profit: 400000,
      qty: 8,
      jumlahTransaksi: 2,
    },
  ],
  loading: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsCustomers).mockReturnValue(BASE as never);
});

describe("CustomersTab", () => {
  it("shows skeleton loading state", () => {
    vi.mocked(useAnalyticsCustomers).mockReturnValue({ ...BASE, loading: true } as never);
    const { container } = render(<CustomersTab />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState with retry when error present", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsCustomers).mockReturnValue({
      ...BASE,
      error: new Error("gagal"),
      refetch,
    });
    render(<CustomersTab />);
    expect(screen.getByText("Gagal memuat Pelanggan.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders 4 Ringkasan Pelanggan KPI cards with simplified Indonesian labels", () => {
    render(<CustomersTab />);
    expect(screen.getByText("Pelanggan Baru")).toBeInTheDocument();
    expect(screen.getByText("Pelanggan Ulang")).toBeInTheDocument();
    expect(screen.getByText("Rata-rata Belanja")).toBeInTheDocument();
    expect(screen.getByText("Nilai Pelanggan")).toBeInTheDocument();
  });

  it("renders hint text explaining each KPI", () => {
    render(<CustomersTab />);
    expect(screen.getByText(/Pelanggan yang baru pertama kali belanja/)).toBeInTheDocument();
    expect(screen.getByText(/Pelanggan yang sudah belanja lebih dari sekali/)).toBeInTheDocument();
  });

  it("tanpa paragraf penjelasan di bawah judul bagian", () => {
    render(<CustomersTab />);
    expect(screen.queryByText(/Gambaran singkat pelanggan Anda/)).toBeNull();
  });

  it("shows anonymous transparency note when anonymousTransactionCount > 0", () => {
    render(<CustomersTab />);
    expect(screen.getByText(/transaksi tanpa nama pembeli/)).toBeInTheDocument();
  });

  it("HIDES anonymous transparency note when both anonymous fields are 0", () => {
    vi.mocked(useAnalyticsCustomers).mockReturnValue({
      ...BASE,
      insight: { ...BASE.insight, anonymousTransactionCount: 0, anonymousRevenue: 0 },
    } as never);
    render(<CustomersTab />);
    expect(screen.queryByText(/tidak dihitung di daftar pelanggan/)).not.toBeInTheDocument();
  });

  it("renders Pelanggan Terbaik sections using nama (BUKAN kode) as identity", () => {
    render(<CustomersTab />);
    expect(screen.getByText("Penjualan Tertinggi")).toBeInTheDocument();
    expect(screen.getByText("Keuntungan Tertinggi")).toBeInTheDocument();
    expect(screen.getByText("Pembelian Terbanyak")).toBeInTheDocument();
    expect(screen.getAllByText("BUDI").length).toBeGreaterThanOrEqual(3);
  });

  it("Ranking Pelanggan is a collapsed <details> (progressive disclosure)", () => {
    const { container } = render(<CustomersTab />);
    const details = container.querySelector("details")!;
    expect(details).toBeInTheDocument();
    expect(details.open).toBe(false);
  });

  it("renders Ranking Pelanggan cards dengan Penjualan/Keuntungan/Jumlah Beli/Transaksi per baris", () => {
    render(<CustomersTab />);
    expect(screen.getByText("Ranking Pelanggan")).toBeInTheDocument();
    expect(screen.getByText("SITI")).toBeInTheDocument();
    expect(screen.getAllByText("Transaksi").length).toBe(2);
  });

  it("shows empty message when ranking is empty", () => {
    vi.mocked(useAnalyticsCustomers).mockReturnValue({ ...BASE, ranking: [] } as never);
    render(<CustomersTab />);
    expect(screen.getByText(/Belum ada transaksi bernama pada periode ini/)).toBeInTheDocument();
  });

  it("pelanggan dipencet: belanjanya di periode ini", () => {
    render(<CustomersTab />);
    fireEvent.click(screen.getAllByRole("button", { name: /BUDI/ })[0]!);
    const sheet = screen.getByRole("dialog");
    expect(sheet).toHaveTextContent("Belanja3 jt");
    expect(sheet).toHaveTextContent("4 kalirata-rata 750 rb");
  });

  it("no ellipsis/truncate/overflow-hidden anywhere in rendered output", () => {
    const { container } = render(<CustomersTab />);
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });
});
