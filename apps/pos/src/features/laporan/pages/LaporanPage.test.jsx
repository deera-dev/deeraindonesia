import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../penjualan", () => ({
  useSalesReport: vi.fn(() => ({ sales: [], loading: false, reload: vi.fn() })),
}));
vi.mock("@deera/shared/components/BackToTop", () => ({
  default: () => null,
}));
vi.mock("../components/FilterBar", () => ({
  default: ({ onFilter }) => (
    <div data-testid="filter-bar">
      <button onClick={() => onFilter("week")} data-testid="week-btn">
        7 Hari
      </button>
    </div>
  ),
}));
vi.mock("../components/SubTabDropdown", () => ({
  default: ({ setSubTab }) => (
    <div data-testid="subtab-dropdown">
      <button onClick={() => setSubTab("ringkasan")} data-testid="ringkasan-btn">
        Ringkasan
      </button>
      <button onClick={() => setSubTab("transaksi")} data-testid="transaksi-btn">
        Transaksi
      </button>
      <button onClick={() => setSubTab("keuangan")} data-testid="keuangan-btn">
        Keuangan
      </button>
    </div>
  ),
}));
vi.mock("../components/LaporanRingkasan", () => ({
  default: ({ onNavigate }) => (
    <div data-testid="ringkasan">
      <button data-testid="ringkasan-open-transaksi" onClick={() => onNavigate("transaksi")} />
    </div>
  ),
}));
vi.mock("../components/LaporanKeuangan", () => ({
  default: () => <div data-testid="keuangan" />,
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
vi.mock("../components/LaporanBep", () => ({
  default: () => <div data-testid="bep" />,
}));

import { useSalesReport } from "../../penjualan";
import { useLaporanSubTabStore } from "../store";
import LaporanPage from "./LaporanPage";

beforeEach(() => {
  useLaporanSubTabStore.setState({ subTab: "ringkasan" });
  vi.clearAllMocks();
  useSalesReport.mockReturnValue({ sales: [], loading: false, reload: vi.fn() });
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

  it("does the same from the picker", () => {
    const onOpenPenjualan = vi.fn();
    render(<LaporanPage location="gudang" onOpenPenjualan={onOpenPenjualan} />);
    fireEvent.click(screen.getByTestId("transaksi-btn"));
    expect(onOpenPenjualan).toHaveBeenCalled();
  });
});

describe("LaporanPage", () => {
  it("renders FilterBar and SubTabDropdown", () => {
    render(<LaporanPage location="gudang" />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
    expect(screen.getByTestId("subtab-dropdown")).toBeInTheDocument();
  });

  it("FilterBar dan SubTabDropdown berdampingan dalam satu baris (flex)", () => {
    render(<LaporanPage location="gudang" />);
    const row = screen.getByTestId("laporan-filter-col").parentElement;
    expect(row).toHaveClass("flex");
    expect(row).toContainElement(screen.getByTestId("laporan-subtab-col"));
  });

  it("shows ringkasan by default", () => {
    render(<LaporanPage location="gudang" />);
    expect(screen.getByTestId("ringkasan")).toBeInTheDocument();
  });

  it("switches to keuangan tab", () => {
    render(<LaporanPage location="gudang" />);
    fireEvent.click(screen.getByTestId("keuangan-btn"));
    expect(screen.getByTestId("keuangan")).toBeInTheDocument();
  });

  it("passes the chosen period to the sales report", () => {
    render(<LaporanPage location="gudang" />);
    fireEvent.click(screen.getByTestId("week-btn"));
    expect(useSalesReport).toHaveBeenLastCalledWith("week");
  });
});
