import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUseKeuanganSales = vi.fn();
vi.mock("../hooks", () => ({ useKeuanganSales: (...a) => mockUseKeuanganSales(...a) }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("./KeuanganExport", () => ({
  default: ({ sales }) => <div data-testid="ekspor">{sales.length}</div>,
}));
vi.mock("./KeuanganReport", () => ({
  default: ({ sales }) => <div>Report {sales.length}</div>,
}));

import KeuanganPage from "./KeuanganPage";

beforeEach(() => mockUseKeuanganSales.mockReset());

describe("KeuanganPage", () => {
  it("tampilkan laporan untuk periode bulan ini", () => {
    mockUseKeuanganSales.mockReturnValue({ sales: [{}, {}], loading: false, error: null });
    render(<KeuanganPage />);
    expect(screen.getByText("Report 2")).toBeInTheDocument();
    expect(within(screen.getAllByRole("banner")[0]).getByTestId("ekspor")).toHaveTextContent("2");
    const [from, to] = mockUseKeuanganSales.mock.calls[0];
    expect(from.endsWith("-01")).toBe(true);
    expect(to >= from).toBe(true);
  });

  it("tampilkan tulisan memuat", () => {
    mockUseKeuanganSales.mockReturnValue({ sales: [], loading: true, error: null });
    render(<KeuanganPage />);
    expect(screen.getByText(/Memuat data keuangan/)).toBeInTheDocument();
    expect(screen.getByTestId("ekspor")).toHaveTextContent("0");
  });

  it("tampilkan error dan tombol coba lagi", () => {
    const refetch = vi.fn();
    mockUseKeuanganSales.mockReturnValue({
      sales: [],
      loading: false,
      error: "Gagal memuat data keuangan.",
      refetch,
    });
    render(<KeuanganPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Gagal memuat data keuangan.");
    fireEvent.click(screen.getByRole("button", { name: /coba lagi/i }));
    expect(refetch).toHaveBeenCalled();
  });

  it("ganti periode memanggil data dengan tanggal baru", () => {
    mockUseKeuanganSales.mockReturnValue({ sales: [], loading: false, error: null });
    render(<KeuanganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hari ini" }));
    const [from, to] = mockUseKeuanganSales.mock.calls.at(-1)!;
    expect(from).toBe(to);
  });
});
