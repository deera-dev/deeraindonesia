import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PosProduct } from "../../../shared/types";
import type { CartItem } from "../schema";
import WarnaPanel from "./WarnaPanel";

const product: PosProduct = {
  kode: "D-01",
  hpp: 80000,
  warna: ["HITAM", "MERAH"],
  variants: [
    { size: "Midi", harga: 100000 },
    { size: "Gamis", harga: 120000 },
  ],
  stokByWarna: {
    Midi: {
      HITAM: { gudang: 5, cideng: 2, tegalgubug: 0 },
      MERAH: { gudang: 0, cideng: 0, tegalgubug: 0 },
    },
    Gamis: { HITAM: { gudang: 3 } },
  },
};
const [midi, gamis] = product.variants!;
const cartLine: CartItem = {
  key: "D-01-Midi",
  kode: "D-01",
  size: "Midi",
  harga: 100000,
  hpp: 0,
  qty: null,
  warna: [{ nama: "HITAM", qty: 2 }],
};

function setup(props: Partial<Parameters<typeof WarnaPanel>[0]> = {}) {
  const fns = {
    onClose: vi.fn(),
    onConfirm: vi.fn(),
    onRemove: vi.fn(),
    onSelectSize: vi.fn(),
    onSelectAll: vi.fn(),
    onReset: vi.fn(),
    onSetWarna: vi.fn(),
    onSetWarnaLoc: vi.fn(),
  };
  const view = render(
    <WarnaPanel
      warnaPanel={{ product, variant: midi! }}
      selectedWarna={{}}
      cart={[]}
      panelQty={{}}
      location="gudang"
      {...fns}
      {...props}
    />,
  );
  return { ...fns, view };
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("WarnaPanel", () => {
  it("returns null when warnaPanel=null", () => {
    const { view } = setup({ warnaPanel: null });
    expect(view.container).toBeEmptyDOMElement();
  });

  it("is one sheet per code, with price and location", () => {
    setup();
    const sheet = screen.getByRole("dialog", { name: "D-01" });
    expect(within(sheet).getByText("Rp 100.000, Gudang")).toBeInTheDocument();
  });

  it("closes from the scrim and the close button", () => {
    const { onClose } = setup();
    fireEvent.click(document.querySelector(".aurum-modal-scrim")!);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("switches size and shows the pieces chosen for each", () => {
    const { onSelectSize } = setup({ panelQty: { Midi: 2, Gamis: 1 } });
    expect(button("Midi · 2")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("Gamis · 1"));
    expect(onSelectSize).toHaveBeenCalledWith(gamis);
  });

  it("the footer counts every size with its own price", () => {
    setup({ selectedWarna: { HITAM: 2 }, panelQty: { Midi: 2, Gamis: 1 } });
    expect(screen.getByRole("status")).toHaveTextContent("3 pcs");
    expect(screen.getByRole("status")).toHaveTextContent("Rp 320.000");
  });

  it("+ Seri picks every color", () => {
    const { onSelectAll } = setup();
    fireEvent.click(button("+ Seri"));
    expect(onSelectAll).toHaveBeenCalled();
  });

  it("+ Seri stops at the stock", () => {
    setup({ selectedWarna: { HITAM: 5 }, panelQty: { Midi: 5 } });
    expect(button("+ Seri")).toBeDisabled();
    expect(screen.queryByText(/nggak cukup buat 1 seri utuh/)).not.toBeInTheDocument();
  });

  it("asks to pick colors when some stock is left but no complete seri", () => {
    const stokByWarna = { Midi: { HITAM: { gudang: 5 }, MERAH: { gudang: 1 } } };
    setup({
      warnaPanel: { product: { ...product, stokByWarna }, variant: midi! },
      selectedWarna: { HITAM: 1, MERAH: 1 },
      panelQty: { Midi: 2 },
    });
    expect(button("+ Seri")).toBeDisabled();
    expect(screen.getByText(/nggak cukup buat 1 seri utuh/)).toBeInTheDocument();
  });

  it("tapping a color row adds one each time", () => {
    const { onSetWarna, view } = setup();
    fireEvent.click(button("Tambah satu HITAM, stok 5"));
    expect(onSetWarna).toHaveBeenCalledWith("HITAM", 1);
    view.unmount();
    const next = setup({ selectedWarna: { HITAM: 1 }, panelQty: { Midi: 1 } });
    fireEvent.click(button("Tambah satu HITAM, stok 5"));
    expect(next.onSetWarna).toHaveBeenCalledWith("HITAM", 2);
  });

  it("the count can be lowered or typed, up to the stock", () => {
    const { onSetWarna } = setup({ selectedWarna: { HITAM: 2 }, panelQty: { Midi: 2 } });
    fireEvent.click(button("Kurangi HITAM"));
    expect(onSetWarna).toHaveBeenLastCalledWith("HITAM", 1);
    fireEvent.change(screen.getByRole("textbox", { name: "Jumlah HITAM" }), {
      target: { value: "99" },
    });
    expect(onSetWarna).toHaveBeenLastCalledWith("HITAM", 5);
  });

  it("stops at the stock", () => {
    setup({ selectedWarna: { HITAM: 5 }, panelQty: { Midi: 5 } });
    expect(button("Tambah HITAM")).toBeDisabled();
    expect(button("Tambah satu HITAM, stok 5")).toBeDisabled();
  });

  it("a color without stock is marked and can't be added", () => {
    setup();
    expect(button("Tambah satu MERAH, habis")).toBeDisabled();
    expect(screen.getByText("habis")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "MERAH" })).not.toBeInTheDocument();
  });

  it("can't be saved empty, except to take a code out of the cart", () => {
    const { view } = setup();
    expect(button("Simpan ke keranjang")).toBeDisabled();
    view.unmount();
    const { onConfirm } = setup({ cart: [cartLine], panelQty: { Midi: 0 } });
    fireEvent.click(button("Simpan ke keranjang"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("empties the choice, and removes a size that is in the cart", () => {
    const { onReset, onRemove, view } = setup({
      cart: [cartLine],
      selectedWarna: { HITAM: 2 },
      panelQty: { Midi: 2 },
    });
    fireEvent.click(button("Kosongkan pilihan"));
    expect(onReset).toHaveBeenCalled();
    fireEvent.click(button("Hapus D-01 Midi dari keranjang"));
    expect(onRemove).toHaveBeenCalled();
    view.unmount();
    setup({ selectedWarna: { HITAM: 2 }, panelQty: { Midi: 2 } });
    expect(screen.queryByRole("button", { name: /Hapus/ })).not.toBeInTheDocument();
  });

  it("warns that saving puts a changed price back", () => {
    const { view } = setup({ cart: [{ ...cartLine, harga: 90000 }] });
    expect(screen.getByText(/Harga Rp 90\.000 balik ke Rp 100\.000/)).toBeInTheDocument();
    view.unmount();
    setup({ cart: [cartLine] });
    expect(screen.queryByText(/balik ke/)).not.toBeInTheDocument();
  });

  describe("semua lokasi", () => {
    it("does not show per-location counts when off", () => {
      setup({ selectedWarna: { HITAM: 2 } });
      expect(screen.queryByText(/Gudang, stok/)).not.toBeInTheDocument();
    });

    it("a tap takes from the active location first, then the next one with stock", () => {
      const first = setup({ gabungan: true });
      fireEvent.click(button("Tambah satu HITAM, stok 7"));
      expect(first.onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "gudang", 1);
      first.view.unmount();
      const next = setup({
        gabungan: true,
        selectedWarna: { HITAM: 5 },
        selectedBreakdown: { HITAM: { gudang: 5 } },
      });
      fireEvent.click(button("Tambah satu HITAM, stok 7"));
      expect(next.onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "cideng", 1);
    });

    it("shows a count per location that has stock, each with its own limit", () => {
      const { onSetWarnaLoc } = setup({
        gabungan: true,
        selectedWarna: { HITAM: 6 },
        selectedBreakdown: { HITAM: { gudang: 4, cideng: 2 } },
      });
      expect(screen.getByText("Gudang, stok 5")).toBeInTheDocument();
      expect(screen.getByText("Cideng, stok 2")).toBeInTheDocument();
      expect(screen.queryByText(/Tegalgubug/)).not.toBeInTheDocument();
      expect(button("Tambah HITAM Cideng")).toBeDisabled();
      fireEvent.click(button("Kurangi HITAM Gudang"));
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "gudang", 3);
    });
  });
});
