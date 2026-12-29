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
    expect(screen.getByText(/2 pcs · Gudang/)).toBeInTheDocument();
    expect(screen.getByText("Rp 150.000")).toBeInTheDocument();
  });

  it("shows the codes, and how many more there are on the photo", () => {
    const items = [
      { kode: "D-07-OSK", size: "Midi", harga: 1, qty: 1 },
      { kode: "D-07-OSK", size: "Gamis", harga: 1, qty: 1 },
      { kode: "D-118-RTW", size: "Midi", harga: 1, qty: 1 },
    ];
    render(<SaleRow sale={{ ...sale, items }} onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.getByText("D-07-OSK, D-118-RTW")).toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
  });

  it("shows the photo it is given", () => {
    const { container } = render(
      <SaleRow sale={sale} photo="https://x.test/a.jpg" onOpen={vi.fn()} onStruk={vi.fn()} />,
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "https://x.test/a.jpg");
  });

  it("says when a sale was changed or is not sent", () => {
    const changed = { ...sale, status: "error", edit_history: [{ note: "x" }] };
    const { rerender } = render(<SaleRow sale={changed} onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.getByText("Diubah")).toBeInTheDocument();
    expect(screen.getByText("Gagal kirim")).toBeInTheDocument();
    rerender(<SaleRow sale={{ ...sale, status: "pending" }} onOpen={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.getByText("Belum kirim")).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: /BUDI/ }));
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
