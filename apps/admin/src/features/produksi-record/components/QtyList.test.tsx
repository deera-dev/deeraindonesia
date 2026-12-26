import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import QtyList from "./QtyList";

const baseEntry = {
  _key: "k1",
  kodeAngka: "07",
  kodeBahan: "OSK",
  variants: [
    { size: "Midi", aktif: true, ld: 110, pb: 130 },
    { size: "Gamis", aktif: false, ld: 110, pb: 140 },
  ],
  warnaList: ["HITAM"],
  qtyMap: { Midi: { HITAM: "5" } },
  template: null,
};

describe("QtyList", () => {
  it("does not render an entry when it has no active variants", () => {
    const allInactive = baseEntry.variants.map((v) => ({ ...v, aktif: false }));
    render(
      <QtyList entries={[{ ...baseEntry, variants: allInactive } as never]} onSetQty={vi.fn()} />,
    );
    expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
  });

  it("shows the product's kode and active size with qty input", () => {
    render(<QtyList entries={[baseEntry as never]} onSetQty={vi.fn()} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.queryByText("Gamis")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("5")).toBeInTheDocument();
  });

  it("calls onSetQty(idx, size, warna, val) when qty input changes", () => {
    const onSetQty = vi.fn();
    render(<QtyList entries={[baseEntry as never]} onSetQty={onSetQty} />);
    fireEvent.change(screen.getByDisplayValue("5"), { target: { value: "10" } });
    expect(onSetQty).toHaveBeenCalledWith(0, "Midi", "HITAM", "10");
  });

  it("shows 'tanpa warna' label when warnaList is empty", () => {
    render(
      <QtyList
        entries={[{ ...baseEntry, warnaList: [], qtyMap: { Midi: { _: "3" } } } as never]}
        onSetQty={vi.fn()}
      />,
    );
    expect(screen.getByText("— (tanpa warna)")).toBeInTheDocument();
  });

  it("shows total baju in the header when > 0", () => {
    render(<QtyList entries={[baseEntry as never]} onSetQty={vi.fn()} />);
    expect(screen.getByText("5 baju")).toBeInTheDocument();
  });

  it("shows HPP & bahan breakdown when template is set", () => {
    const tpl = {
      total_hpp: 85000,
      bahan_items: [{ nama_bahan: "Wolfis", qty_per_baju: 2, satuan: "yard" }],
    };
    render(<QtyList entries={[{ ...baseEntry, template: tpl } as never]} onSetQty={vi.fn()} />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
    expect(screen.getByText(/85\.000/)).toBeInTheDocument();
  });

  it("shows warning when a bahan_item has qty_per_baju = 0", () => {
    const tpl = {
      total_hpp: 85000,
      bahan_items: [{ nama_bahan: "Wolfis", qty_per_baju: 0, satuan: "yard" }],
    };
    render(<QtyList entries={[{ ...baseEntry, template: tpl } as never]} onSetQty={vi.fn()} />);
    expect(screen.getByText(/qty\/baju = 0/)).toBeInTheDocument();
  });

  it("shows 'TIDAK akan tercatat di Stok Bahan' warning when template is false", () => {
    render(<QtyList entries={[{ ...baseEntry, template: false } as never]} onSetQty={vi.fn()} />);
    expect(screen.getByText(/TIDAK akan tercatat di Stok Bahan/)).toBeInTheDocument();
  });

  it("does not show the Stok Bahan warning when template is set", () => {
    const tpl = { total_hpp: 85000, bahan_items: [] };
    render(<QtyList entries={[{ ...baseEntry, template: tpl } as never]} onSetQty={vi.fn()} />);
    expect(screen.queryByText(/TIDAK akan tercatat di Stok Bahan/)).not.toBeInTheDocument();
  });

  it("does not show the Stok Bahan warning when template is still null (not yet checked)", () => {
    render(<QtyList entries={[{ ...baseEntry, template: null } as never]} onSetQty={vi.fn()} />);
    expect(screen.queryByText(/TIDAK akan tercatat di Stok Bahan/)).not.toBeInTheDocument();
  });
});
