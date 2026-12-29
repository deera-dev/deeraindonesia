import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("../../../shared/lib/salesUtils", () => ({
  effectiveQty: (item) => item.qty ?? 1,
}));

import LaporanRingkasan from "./LaporanRingkasan";

const sales = [
  {
    id: "s1",
    type: "sale",
    date: "2026-07-04",
    total: 300000,
    buyer_name: "BUDI",
    items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 60000, qty: 3 }],
  },
  { id: "r1", type: "retur", date: "2026-07-04", total: 100000, items: [] },
];

describe("LaporanRingkasan", () => {
  it("menampilkan transaksi, pcs, omset, terlaris dan top pembeli", () => {
    render(<LaporanRingkasan sales={sales as never} onNavigate={vi.fn()} />);
    expect(screen.getByText("Omset")).toBeInTheDocument();
    expect(screen.getAllByText("Rp 300000").length).toBeGreaterThan(0);
    expect(screen.getByText(/^1 transaksi, 3 pcs/)).toBeInTheDocument();
    expect(screen.getByText("D-01")).toBeInTheDocument();
    expect(screen.getByText("3 pcs")).toBeInTheDocument();
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("menampilkan paling banyak 5 kode, terlaris di atas", () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ kode: `D-0${n}`, size: "Midi", qty: n }));
    render(<LaporanRingkasan sales={[{ ...sales[0], items }] as never} onNavigate={vi.fn()} />);
    expect(screen.getAllByText(/^D-0\d$/).map((el) => el.textContent)).toEqual([
      "D-06",
      "D-05",
      "D-04",
      "D-03",
      "D-02",
    ]);
  });

  it("tidak menampilkan untung, margin atau BEP ke kasir", () => {
    render(<LaporanRingkasan sales={sales as never} onNavigate={vi.fn()} />);
    expect(screen.queryByText(/Keuntungan|Margin|BEP|Saldo/)).not.toBeInTheDocument();
  });

  it("tanpa data menampilkan teks kosong", () => {
    render(<LaporanRingkasan sales={[]} onNavigate={vi.fn()} />);
    expect(screen.getByText("Belum ada penjualan di periode ini.")).toBeInTheDocument();
  });

  it("kartu omset membuka daftar transaksi", () => {
    const onNavigate = vi.fn();
    render(<LaporanRingkasan sales={sales as never} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole("button", { name: /Omset/ }));
    expect(onNavigate).toHaveBeenCalledWith("transaksi");
  });
});
