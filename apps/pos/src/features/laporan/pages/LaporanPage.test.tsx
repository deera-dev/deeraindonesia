import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../penjualan", () => ({
  useSalesReport: vi.fn(() => ({ sales: [], loading: false, reload: vi.fn() })),
}));
vi.mock("@deera/shared/components/BackToTop", () => ({
  default: () => null,
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: {},
  getMarketLabel: (l) => l,
}));
vi.mock("../components/LaporanRingkasan", () => ({
  default: ({ onNavigate }) => (
    <div data-testid="ringkasan">
      <button data-testid="ringkasan-open-transaksi" onClick={() => onNavigate("transaksi")} />
    </div>
  ),
}));
vi.mock("../components/LaporanStok", () => ({
  default: () => <div data-testid="stok" />,
}));
vi.mock("../components/LaporanPembeli", () => ({
  default: () => <div data-testid="pembeli" />,
}));
vi.mock("../components/LaporanPasar", () => ({
  default: () => <div data-testid="pasar" />,
}));

import { useSalesReport } from "../../penjualan";
import { useLaporanSubTabStore } from "../store";
import LaporanPage from "./LaporanPage";

beforeEach(() => {
  useLaporanSubTabStore.setState({ subTab: "ringkasan" });
  vi.clearAllMocks();
  vi.mocked(useSalesReport).mockReturnValue({
    sales: [],
    loading: false,
    reload: vi.fn(),
  } as never);
});

describe("LaporanPage — no transaction list", () => {
  it("shows the summary even when Transaksi was the last tab", () => {
    useLaporanSubTabStore.setState({ subTab: "transaksi" });
    render(<LaporanPage location="gudang" />);
    expect(screen.getByTestId("ringkasan")).toBeInTheDocument();
  });

  it("sends a request for transactions to the Penjualan menu", () => {
    const onOpenPenjualan = vi.fn();
    render(<LaporanPage location="gudang" onOpenPenjualan={onOpenPenjualan} />);
    fireEvent.click(screen.getByTestId("ringkasan-open-transaksi"));
    expect(onOpenPenjualan).toHaveBeenCalled();
    expect(useLaporanSubTabStore.getState().subTab).toBe("ringkasan");
  });

  it("has no Transaksi tab any more", () => {
    render(<LaporanPage location="gudang" />);
    expect(screen.queryByRole("tab", { name: "Transaksi" })).not.toBeInTheDocument();
  });
});

describe("LaporanPage", () => {
  it("shows a fixed title and plain tabs", () => {
    render(<LaporanPage location="gudang" />);
    expect(screen.getByRole("heading", { name: "Laporan" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Ringkasan",
      "Pasar",
      "Stok",
      "Pembeli",
    ]);
    expect(screen.getByRole("tab", { name: "Ringkasan" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows ringkasan by default", () => {
    render(<LaporanPage location="gudang" />);
    expect(screen.getByTestId("ringkasan")).toBeInTheDocument();
  });

  it.each([
    ["Pasar", "pasar"],
    ["Stok", "stok"],
    ["Pembeli", "pembeli"],
  ])("switches to %s", (name, testId) => {
    render(<LaporanPage location="gudang" />);
    fireEvent.click(screen.getByRole("tab", { name }));
    expect(screen.getByTestId(testId)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Laporan" })).toBeInTheDocument();
  });

  it("tanpa BEP dan Keuangan untuk kasir, tab lama kembali ke Ringkasan", () => {
    useLaporanSubTabStore.setState({ subTab: "bep" as never });
    render(<LaporanPage location="gudang" />);
    expect(screen.queryByRole("tab", { name: "BEP" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Keuangan" })).not.toBeInTheDocument();
    expect(screen.getByTestId("ringkasan")).toBeInTheDocument();
  });

  it("asks for today's sales first, then the chosen period", () => {
    render(<LaporanPage location="gudang" />);
    const first = vi.mocked(useSalesReport).mock.calls[0][0];
    const [from, to] = first.split(":");
    expect(from).toBe(to);
    fireEvent.click(screen.getByRole("button", { name: "Bulan ini" }));
    const last = vi.mocked(useSalesReport).mock.calls.at(-1)![0];
    expect(last).toMatch(/^\d{4}-\d{2}-01:\d{4}-\d{2}-\d{2}$/);
  });

  it("has one date on the market tab: today, whatever period was chosen before", () => {
    render(<LaporanPage location="gudang" />);
    fireEvent.click(screen.getByRole("button", { name: "Bulan ini" }));
    fireEvent.click(screen.getByRole("tab", { name: "Pasar" }));
    expect(screen.queryByRole("group", { name: "Periode" })).not.toBeInTheDocument();
    const [from, to] = vi.mocked(useSalesReport).mock.calls.at(-1)![0].split(":");
    expect(from).toBe(to);
    fireEvent.click(screen.getByRole("tab", { name: "Stok" }));
    expect(screen.getByRole("button", { name: "Bulan ini" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows a loading text while the report loads", () => {
    vi.mocked(useSalesReport).mockReturnValue({
      sales: [],
      loading: true,
      reload: vi.fn(),
    } as never);
    render(<LaporanPage location="gudang" />);
    expect(screen.getByText("Memuat laporan...")).toBeInTheDocument();
  });
});
