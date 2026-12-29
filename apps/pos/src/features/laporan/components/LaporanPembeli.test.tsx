import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  getMarketLabel: (loc) => ({ gudang: "Gudang", cideng: "Cideng" })[loc] ?? loc,
}));
vi.mock("../../pelanggan", () => ({
  PelangganRiwayatModal: ({ pelanggan, onClose }) => (
    <button data-testid="riwayat" onClick={onClose}>
      {JSON.stringify(pelanggan)}
    </button>
  ),
}));

import LaporanPembeli from "./LaporanPembeli";

const sales = [
  {
    id: "s1",
    type: "sale",
    buyer_name: "BUDI",
    buyer_hp: "081",
    location: "gudang",
    total: 200000,
  },
  {
    id: "s2",
    type: "sale",
    buyer_name: "BUDI",
    buyer_hp: "081",
    location: "cideng",
    total: 100000,
  },
  { id: "s3", type: "sale", buyer_name: "ANI", buyer_hp: "082", location: "gudang", total: 150000 },
  { id: "s4", type: "sale", buyer_name: null, location: "gudang", total: 80000 },
  { id: "s5", type: "retur", buyer_name: "BUDI", location: "gudang", total: 50000 },
];

describe("LaporanPembeli", () => {
  it("shows empty message when no sales", () => {
    render(<LaporanPembeli sales={[]} />);
    expect(screen.getByText(/Belum ada/i)).toBeInTheDocument();
  });

  it("renders top pembeli", () => {
    render(<LaporanPembeli sales={sales as never} />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.getByText("ANI")).toBeInTheDocument();
  });

  it("aggregates total per pembeli (excludes retur)", () => {
    render(<LaporanPembeli sales={sales as never} />);
    expect(screen.getByText(/300000/)).toBeInTheDocument();
  });

  it("shows anonymous count", () => {
    render(<LaporanPembeli sales={sales as never} />);
    expect(screen.getByText(/tanpa nama|anonim|Anonim/i)).toBeInTheDocument();
  });

  it("shows location breakdown", () => {
    render(<LaporanPembeli sales={sales as never} />);
    expect(screen.getByText(/Gudang/)).toBeInTheDocument();
  });

  it("opens the buyer's history from the row, by customer id when there is one", () => {
    const known = [{ ...sales[0], pelanggan_id: "p1" }, sales[2]];
    render(<LaporanPembeli sales={known as never} />);
    fireEvent.click(screen.getByRole("button", { name: /BUDI/ }));
    expect(screen.getByTestId("riwayat")).toHaveTextContent(
      JSON.stringify({ id: "p1", nama: "BUDI", no_hp: "081" }),
    );
    fireEvent.click(screen.getByTestId("riwayat"));
    fireEvent.click(screen.getByRole("button", { name: /ANI/ }));
    expect(screen.getByTestId("riwayat")).toHaveTextContent(JSON.stringify({ nama: "ANI" }));
  });
});
