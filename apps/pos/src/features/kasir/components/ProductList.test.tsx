import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PosProduct } from "../../../shared/types";
import type { CartItem } from "../schema";
import ProductList from "./ProductList";

vi.mock("@deera/shared/lib/cloudinary", () => ({
  cldUrl: (url: string) => url,
}));

const p1: PosProduct = {
  kode: "D-01",
  hpp: 80000,
  image: "img.jpg",
  warna: ["HITAM", "MERAH"],
  variants: [
    { size: "Midi", harga: 100000 },
    { size: "Gamis", harga: 120000 },
  ],
  stokByWarna: {
    Midi: { HITAM: { gudang: 3 }, MERAH: { gudang: 2 } },
    Gamis: { HITAM: { gudang: 4 }, MERAH: { gudang: 0 } },
  },
};
const soldOut: PosProduct = {
  ...p1,
  kode: "D-02",
  variants: [{ size: "Midi", harga: 100000 }],
  stokByWarna: { Midi: { HITAM: { gudang: 0, cideng: 6 } } },
};
const plain: PosProduct = {
  kode: "D-03",
  warna: [],
  variants: [{ size: "Midi", harga: 90000 }],
  stokByWarna: { Midi: { _: { gudang: 7 } } },
};

const line = (size: string, warna: Record<string, number>, kode = "D-01"): CartItem => ({
  key: `${kode}-${size}`,
  kode,
  size,
  harga: 100000,
  hpp: 0,
  qty: null,
  warna: Object.entries(warna).map(([nama, qty]) => ({ nama, qty })),
});

function setup(props: Partial<Parameters<typeof ProductList>[0]> = {}) {
  const onOpen = vi.fn();
  const onAddSeri = vi.fn();
  render(
    <ProductList
      products={[p1]}
      cart={[]}
      showPhotos={false}
      location="gudang"
      loading={false}
      gabungan={false}
      onOpen={onOpen}
      onAddSeri={onAddSeri}
      {...props}
    />,
  );
  return { onOpen, onAddSeri };
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("ProductList", () => {
  it("shows loading text when loading=true", () => {
    setup({ products: [], loading: true });
    expect(screen.getByText("Memuat produk...")).toBeInTheDocument();
  });

  it("shows empty message when no products", () => {
    setup({ products: [] });
    expect(screen.getByText("Produk tidak ditemukan")).toBeInTheDocument();
  });

  it("never shows HPP to the cashier", () => {
    setup();
    expect(screen.queryByText(/HPP|80\.?000/)).not.toBeInTheDocument();
  });

  describe("rows", () => {
    it("shows the photo, code, price and stock of every size", () => {
      setup();
      expect(document.querySelector("img")).toHaveAttribute("src", "img.jpg");
      expect(screen.getByText("D-01")).toBeInTheDocument();
      const midi = button("Pilih warna D-01 Midi");
      expect(midi).toHaveTextContent("Midi Rp 100.000");
      expect(within(midi).getByText("5 pcs")).toBeInTheDocument();
    });

    it("says when a seri is not complete", () => {
      setup();
      expect(screen.getByText("4 pcs, 1 dari 2 warna")).toBeInTheDocument();
    });

    it("+ Seri adds that size without opening the sheet", () => {
      const { onOpen, onAddSeri } = setup();
      fireEvent.click(button("+ Seri D-01 Gamis"));
      expect(onAddSeri).toHaveBeenCalledWith(p1, p1.variants![1]);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it("counts the complete seri already in the cart", () => {
      setup({ cart: [line("Midi", { HITAM: 2, MERAH: 1 }), line("Gamis", { HITAM: 2 })] });
      expect(button("1 seri ✓ D-01 Midi")).toBeEnabled();
      expect(button("2 seri ✓ D-01 Gamis")).toBeEnabled();
    });

    it("tapping a size opens the sheet at that size, the photo opens the first one", () => {
      const { onOpen } = setup();
      fireEvent.click(button("Pilih warna D-01 Gamis"));
      expect(onOpen).toHaveBeenLastCalledWith(p1, p1.variants![1]);
      fireEvent.click(button("Buka D-01"));
      expect(onOpen).toHaveBeenLastCalledWith(p1, p1.variants![0]);
    });

    it("a sold out size can't be added or opened", () => {
      setup({ products: [soldOut] });
      expect(screen.getByText("Habis")).toBeInTheDocument();
      expect(button("+ Seri D-02 Midi")).toBeDisabled();
      expect(screen.getAllByRole("button")).toHaveLength(1);
    });

    it("counts the stock of all locations when gabungan is on", () => {
      setup({ products: [soldOut], gabungan: true });
      expect(screen.queryByText("Habis")).not.toBeInTheDocument();
      expect(screen.getByText("6 pcs, 1 dari 2 warna")).toBeInTheDocument();
    });

    it("a size without a price can't be sold", () => {
      setup({ products: [{ ...p1, variants: [{ size: "Midi", harga: 0 }] }] });
      expect(screen.getAllByText(/belum ada harga/)).toHaveLength(2);
      expect(button("+ Seri D-01 Midi")).toBeDisabled();
    });

    it("a product without colors adds one piece at a time", () => {
      const inCart = { ...line("Midi", {}, "D-03"), warna: null, qty: 2 };
      const { onAddSeri } = setup({ products: [plain], cart: [inCart] });
      fireEvent.click(button("2 pcs ✓ D-03 Midi"));
      expect(onAddSeri).toHaveBeenCalledWith(plain, plain.variants![0]);
    });
  });

  describe("photos", () => {
    it("shows one tile per code with its stock and the pieces in the cart", () => {
      setup({ showPhotos: true, cart: [line("Midi", { HITAM: 2 }), line("Gamis", { HITAM: 1 })] });
      const tile = button("Buka D-01");
      expect(tile).toHaveTextContent("9 pcs");
      expect(within(tile).getByText("3")).toBeInTheDocument();
    });

    it("tapping a tile opens the sheet", () => {
      const { onOpen } = setup({ showPhotos: true });
      fireEvent.click(button("Buka D-01"));
      expect(onOpen).toHaveBeenCalledWith(p1, p1.variants![0]);
    });

    it("a sold out tile can't be tapped, unless other locations count", () => {
      setup({ showPhotos: true, products: [soldOut] });
      expect(screen.getByText("Habis")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("uses the stock of all locations when gabungan is on", () => {
      const { onOpen } = setup({ showPhotos: true, products: [soldOut], gabungan: true });
      fireEvent.click(button("Buka D-02"));
      expect(onOpen).toHaveBeenCalled();
    });

    it("a product without colors offers its sizes", () => {
      const { onOpen, onAddSeri } = setup({ showPhotos: true, products: [plain] });
      fireEvent.click(button("Buka D-03"));
      expect(onOpen).not.toHaveBeenCalled();
      const sheet = screen.getByRole("dialog", { name: "D-03" });
      fireEvent.click(within(sheet).getByRole("button", { name: "+ 1 D-03 Midi" }));
      expect(onAddSeri).toHaveBeenCalledWith(plain, plain.variants![0]);
    });
  });
});
