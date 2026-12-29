import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CartItem as CartItemData } from "../schema";
import CartItem from "./CartItem";

const simpleItem: CartItemData = {
  key: "D-01-Midi",
  kode: "D-01",
  size: "Midi",
  harga: 100000,
  hpp: 0,
  qty: 2,
  warna: null,
};
const warnaItem: CartItemData = {
  ...simpleItem,
  qty: null,
  warna: [
    { nama: "HITAM", qty: 2 },
    { nama: "MERAH", qty: 1 },
  ],
};

function setup(props: Partial<Parameters<typeof CartItem>[0]> = {}) {
  const fns = {
    onEditPrice: vi.fn(),
    onSavePrice: vi.fn(),
    onCancelPrice: vi.fn(),
    onUpdateQty: vi.fn(),
    onRemove: vi.fn(),
    onEditWarna: vi.fn(),
  };
  render(<CartItem item={warnaItem} isEditingPrice={false} {...fns} {...props} />);
  return fns;
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("CartItem", () => {
  it("shows code, size, count and total on one row", () => {
    setup();
    expect(screen.getByText("D-01")).toBeInTheDocument();
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.getByText("Rp 300.000")).toBeInTheDocument();
    expect(screen.getByText("3 × 100.000")).toBeInTheDocument();
  });

  it("names every color with its count", () => {
    setup({ warnaTotal: 2 });
    expect(screen.getByText("Hitam 2, Merah 1")).toBeInTheDocument();
  });

  it("says seri when every color of the product has the same count", () => {
    const item = { ...warnaItem, warna: warnaItem.warna!.map((w) => ({ ...w, qty: 2 })) };
    setup({ item, warnaTotal: 2 });
    expect(screen.getByText("2 seri, 2 warna")).toBeInTheDocument();
  });

  it("does not call it a seri when a color is missing", () => {
    const item = { ...warnaItem, warna: warnaItem.warna!.map((w) => ({ ...w, qty: 1 })) };
    setup({ item, warnaTotal: 3 });
    expect(screen.getByText("Hitam 1, Merah 1")).toBeInTheDocument();
  });

  it("tapping the row opens the colors", () => {
    const { onEditWarna } = setup();
    fireEvent.click(button("Ubah warna D-01 Midi"));
    expect(onEditWarna).toHaveBeenCalled();
  });

  it("tapping the price starts editing it", () => {
    const { onEditPrice, onEditWarna } = setup();
    fireEvent.click(button("Ubah harga D-01 Midi, Rp 100.000 per pcs"));
    expect(onEditPrice).toHaveBeenCalled();
    expect(onEditWarna).not.toHaveBeenCalled();
  });

  it("saves or cancels a new price", () => {
    const { onSavePrice, onCancelPrice } = setup({ isEditingPrice: true });
    fireEvent.change(screen.getByRole("textbox", { name: "Harga per pcs" }), {
      target: { value: "85000" },
    });
    fireEvent.click(button("Simpan harga"));
    expect(onSavePrice).toHaveBeenCalledWith(85000);
    fireEvent.click(button("Batal"));
    expect(onCancelPrice).toHaveBeenCalled();
  });

  it("shows where the pieces come from only when there is more than one place", () => {
    const split = {
      ...warnaItem,
      warna: [
        {
          nama: "HITAM",
          qty: 6,
          breakdown: [
            { location: "gudang", qty: 4 },
            { location: "cideng", qty: 2 },
          ],
        },
        { nama: "MERAH", qty: 1, breakdown: [{ location: "gudang", qty: 1 }] },
      ],
    };
    setup({ item: split });
    expect(screen.getByText("Gudang 5 · Cideng 2")).toBeInTheDocument();
  });

  it("no location line for a single location", () => {
    setup({ item: { ...simpleItem, breakdown: [{ location: "gudang", qty: 2 }] } });
    expect(screen.queryByText(/Gudang/)).not.toBeInTheDocument();
  });

  it("a colored item that is no longer sold can still be removed", () => {
    const { onRemove } = setup({ onEditWarna: undefined });
    expect(screen.queryByRole("button", { name: /Ubah warna/ })).not.toBeInTheDocument();
    fireEvent.click(button("Hapus D-01 Midi"));
    expect(onRemove).toHaveBeenCalled();
  });

  describe("without colors", () => {
    it("changes the count on the row", () => {
      const { onUpdateQty } = setup({ item: simpleItem });
      fireEvent.click(button("Tambah D-01 Midi"));
      expect(onUpdateQty).toHaveBeenLastCalledWith(1);
      fireEvent.click(button("Kurangi D-01 Midi"));
      expect(onUpdateQty).toHaveBeenLastCalledWith(-1);
    });

    it("a typed count is sent as a difference; emptying the field changes nothing", () => {
      const { onUpdateQty } = setup({ item: simpleItem });
      const field = screen.getByRole("textbox", { name: "Jumlah D-01 Midi" });
      fireEvent.change(field, { target: { value: "" } });
      expect(onUpdateQty).not.toHaveBeenCalled();
      expect(field).toHaveValue("");
      fireEvent.change(field, { target: { value: "12" } });
      expect(onUpdateQty).toHaveBeenCalledWith(10);
      fireEvent.change(field, { target: { value: "" } });
      fireEvent.blur(field);
      expect(field).toHaveValue("2");
    });

    it("a typed count stops at the stock", () => {
      const { onUpdateQty } = setup({ item: simpleItem, stok: 10 });
      fireEvent.change(screen.getByRole("textbox", { name: "Jumlah D-01 Midi" }), {
        target: { value: "100" },
      });
      expect(onUpdateQty).toHaveBeenCalledWith(8);
    });

    it("has a remove button and no colors to open", () => {
      const { onRemove } = setup({ item: simpleItem });
      expect(screen.queryByRole("button", { name: /Ubah warna/ })).not.toBeInTheDocument();
      fireEvent.click(button("Hapus D-01 Midi"));
      expect(onRemove).toHaveBeenCalled();
    });
  });
});
