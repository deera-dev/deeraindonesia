import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

const sales: Record<string, unknown[]> = {
  p1: [{ id: "s1", kode: "D-01", total: 150000 }],
  p2: [{ id: "s2", kode: "D-02", total: 90000 }],
};
vi.mock("../hooks", () => ({
  usePelanggan: () => ({
    pelanggan: [
      { id: "p1", nama: "BUDI", no_hp: "081", alamat: "Tegal" },
      { id: "p2", nama: "ANI", no_hp: null, alamat: "Kudus" },
    ],
    loading: false,
    reload: vi.fn(),
  }),
  useSalesByPelanggan: (id: string) => ({
    sales: (sales[id] ?? []).map((s) => {
      const { id: saleId, kode, total } = s as { id: string; kode: string; total: number };
      return {
        id: saleId,
        type: "sale",
        date: "2026-12-25",
        created_at: "2026-12-25T03:15:00.000Z",
        location: "cideng",
        total,
        items: [{ kode, size: "Midi", harga: total, qty: 1 }],
      };
    }),
    loading: false,
    error: null,
    reload: vi.fn(),
  }),
  useSalesByBuyerName: () => ({ sales: [], loading: false, error: null, reload: vi.fn() }),
}));

import PelangganPage from "./PelangganPage";

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

const rowOf = (nama: string) => screen.getByRole("row", { name: new RegExp(nama) });

describe("PelangganPage on a laptop", () => {
  it("shows number and address in a table and edits from the row", () => {
    render(<PelangganPage />);
    expect(rowOf("BUDI")).toHaveTextContent(/081.*Tegal/);
    expect(within(rowOf("BUDI")).getByRole("link", { name: "Telepon 081" })).toBeInTheDocument();
    fireEvent.click(within(rowOf("ANI")).getByRole("button", { name: "Ubah ANI" }));
    expect(screen.getByRole("dialog", { name: "Ubah Pelanggan" })).toBeInTheDocument();
  });

  it("swaps the history beside the list, an open sale included", () => {
    render(<PelangganPage />);
    fireEvent.click(rowOf("BUDI"));
    const history = screen.getByRole("dialog", { name: "BUDI" });
    fireEvent.click(within(history).getByText("D-01"));
    expect(screen.getByRole("dialog", { name: "Detail Transaksi" })).toBeInTheDocument();

    fireEvent.click(rowOf("ANI"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "ANI" })).toHaveTextContent("D-02");
  });
});
