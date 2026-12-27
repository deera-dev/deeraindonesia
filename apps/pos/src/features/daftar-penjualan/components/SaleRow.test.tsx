import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: {},
  getMarketLabel: (l) => (l === "gudang" ? "Gudang" : l),
}));

import SaleRow from "./SaleRow";

const sale = {
  id: 1,
  type: "sale",
  date: "2026-08-01",
  created_at: "2026-08-01T10:00:00Z",
  location: "gudang",
  buyer_name: "BUDI",
  total: 150000,
  items: [{ kode: "D-07-OSK", size: "Midi", harga: 150000, qty: 2 }],
};

describe("SaleRow", () => {
  it("shows the buyer, place and pieces", () => {
    render(<SaleRow sale={sale} onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.getByText(/Gudang · 2 pcs/)).toBeInTheDocument();
    expect(screen.getByText("Rp 150.000")).toBeInTheDocument();
  });

  it("shows the date in place of the buyer when asked", () => {
    render(<SaleRow sale={sale} byDate note="Catatan" onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.queryByText("BUDI")).not.toBeInTheDocument();
    expect(screen.getByText(/1 Agu 2026/)).toBeInTheDocument();
    expect(screen.getByText("Catatan")).toBeInTheDocument();
  });

  it("opens the struk and the detail", () => {
    const onOpen = vi.fn();
    const onStruk = vi.fn();
    render(<SaleRow sale={sale} onOpen={onOpen} onStruk={onStruk} />);
    fireEvent.click(screen.getByRole("button", { name: "Struk" }));
    expect(onStruk).toHaveBeenCalledWith(sale);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain" }));
    expect(onOpen).toHaveBeenCalledWith(sale);
  });

  it("tombol Retur di kartu memanggil onRetur", () => {
    const onRetur = vi.fn();
    render(<SaleRow sale={sale} onOpen={vi.fn()} onStruk={vi.fn()} onRetur={onRetur} />);
    fireEvent.click(screen.getByRole("button", { name: "Retur" }));
    expect(onRetur).toHaveBeenCalledWith(sale);
  });

  it("tanpa tombol Retur untuk baris retur atau yang sudah habis diretur", () => {
    const { rerender } = render(
      <SaleRow
        sale={{ ...sale, type: "retur" }}
        onOpen={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Retur" })).not.toBeInTheDocument();
    rerender(
      <SaleRow
        sale={sale}
        view={{ ...sale, items: [] } as never}
        onOpen={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "Retur" })).not.toBeInTheDocument();
  });

  it("tanpa onRetur tidak ada tombol Retur", () => {
    render(<SaleRow sale={sale} onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Retur" })).not.toBeInTheDocument();
  });
});
