import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: {},
  getMarketLabel: (l) => l,
}));

import SaleDetail from "./SaleDetail";

const sale = {
  id: 1,
  type: "sale",
  date: "2026-08-01",
  created_at: "2026-08-01T10:00:00Z",
  location: "gudang",
  buyer_name: "BUDI",
  total: 150000,
  items: [{ kode: "D-07-OSK", size: "Midi", harga: 150000, qty: 1 }],
};

const all = () => ({
  onStruk: vi.fn(),
  onFoto: vi.fn(),
  onSuratJalan: vi.fn(),
  onRetur: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onBuyer: vi.fn(),
});

describe("SaleDetail", () => {
  it("shows every action that is given", () => {
    render(<SaleDetail sale={sale} onClose={vi.fn()} {...all()} />);
    for (const name of [
      "Struk",
      "Kirim Foto",
      "Surat Jalan",
      "Retur",
      "Ubah",
      "Riwayat belanja",
      "Hapus",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("leaves out actions that are not given", () => {
    render(<SaleDetail sale={sale} onClose={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Struk" })).toBeInTheDocument();
    for (const name of ["Kirim Foto", "Surat Jalan", "Retur", "Ubah", "Hapus", "Riwayat belanja"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("closes itself and runs the action with the sale", () => {
    const actions = all();
    const onClose = vi.fn();
    render(<SaleDetail sale={sale} onClose={onClose} {...actions} />);
    fireEvent.click(screen.getByRole("button", { name: "Retur" }));
    expect(onClose).toHaveBeenCalled();
    expect(actions.onRetur).toHaveBeenCalledWith(sale);
  });

  it("keeps the total, Struk and Retur in the bottom bar", () => {
    render(<SaleDetail sale={sale} onClose={vi.fn()} {...all()} />);
    const bar = screen.getByRole("button", { name: "Struk" }).parentElement as HTMLElement;
    expect(bar).toContainElement(screen.getByRole("button", { name: "Retur" }));
    expect(bar).toHaveTextContent("Rp 150.000");
  });

  it("shows subtotal and discount", () => {
    render(<SaleDetail sale={{ ...sale, discount: 5000 }} onClose={vi.fn()} {...all()} />);
    expect(screen.getByText("Rp 155.000")).toBeInTheDocument();
    expect(screen.getByText("− Rp 5.000")).toBeInTheDocument();
  });

  it("lists what each edit changed, with or without a reason", () => {
    const edit_history = [
      { at: "2026-08-01T11:00:00Z", by: "ani@deera.id", note: "salah harga" },
      {
        at: "2026-08-01T12:00:00Z",
        by: "budi@deera.id",
        note: "",
        changes: [{ type: "discount" as const, from: 0, to: 5000 }],
      },
    ];
    render(<SaleDetail sale={{ ...sale, edit_history }} onClose={vi.fn()} {...all()} />);
    expect(screen.getByText(/ani@deera\.id · salah harga$/)).toBeInTheDocument();
    expect(screen.getByText(/budi@deera\.id$/)).toBeInTheDocument();
    expect(screen.getByText("Diskon: Rp 0 jadi Rp 5.000")).toBeInTheDocument();
  });

  it("renders nothing without a sale", () => {
    render(<SaleDetail sale={null} onClose={vi.fn()} onStruk={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
