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
  const onRemoveSeri = vi.fn();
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
      onRemoveSeri={onRemoveSeri}
      {...props}
    />,
  );
  return { onOpen, onAddSeri, onRemoveSeri };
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
      expect(screen.getByText("Midi").parentElement).toHaveTextContent("Midi 5 pcs");
      expect(screen.getByText("Rp 100.000")).toBeInTheDocument();
      expect(screen.getByText("Rp 120.000")).toBeInTheDocument();
    });

    it("shows one price under the code when every size costs the same", () => {
      const variants = p1.variants!.map((v) => ({ ...v, harga: 100000 }));
      setup({ products: [{ ...p1, variants }] });
      expect(screen.getAllByText("Rp 100.000")).toHaveLength(1);
    });

    it("says how many seri the stock allows, and when a color is missing", () => {
      setup();
      expect(screen.getByText("cukup 2 seri")).toBeInTheDocument();
      expect(screen.getByText("1 dari 2 warna, cukup 4 seri")).toBeInTheDocument();
    });

    it("+ Seri adds that size without opening the sheet", () => {
      const { onOpen, onAddSeri } = setup();
      fireEvent.click(button("+ Seri D-01 Gamis"));
      expect(onAddSeri).toHaveBeenCalledWith(p1, p1.variants![1]);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it("becomes minus, the amount written out, and plus", () => {
      const { onAddSeri, onRemoveSeri } = setup({ cart: [line("Midi", { HITAM: 1, MERAH: 1 })] });
      const control = screen.getByRole("group", { name: "Di keranjang D-01 Midi" });
      expect(within(control).getByRole("status")).toHaveTextContent("1 seri2 pcs");
      fireEvent.click(button("Tambah 1 seri D-01 Midi"));
      expect(onAddSeri).toHaveBeenCalledWith(p1, p1.variants![0]);
      fireEvent.click(button("Kurangi 1 seri D-01 Midi"));
      expect(onRemoveSeri).toHaveBeenCalledWith(p1, p1.variants![0]);
    });

    it("names loose pieces apart from the seri", () => {
      setup({ cart: [line("Midi", { HITAM: 3, MERAH: 1 }), line("Gamis", { MERAH: 2 })] });
      const amount = (size: string) =>
        within(screen.getByRole("group", { name: `Di keranjang D-01 ${size}` })).getByRole(
          "status",
        );
      expect(amount("Midi")).toHaveTextContent("1 seri+ 2 pcs");
      expect(amount("Gamis")).toHaveTextContent("2 pcs");
      expect(button("Ubah warna D-01 Gamis")).toBeEnabled();
    });

    it("plus leads to the colors when no complete seri is left, and stops at the stock", () => {
      setup({ cart: [line("Midi", { HITAM: 2, MERAH: 2 }), line("Gamis", { HITAM: 4 })] });
      expect(button("Pilih warna yang masih ada D-01 Midi")).toBeEnabled();
      expect(button("Pilih warna yang masih ada D-01 Gamis")).toBeDisabled();
    });

    it("Warna and the photo open the sheet", () => {
      const { onOpen } = setup();
      fireEvent.click(button("Pilih warna D-01"));
      fireEvent.click(button("Buka D-01"));
      expect(onOpen).toHaveBeenCalledTimes(2);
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
      expect(screen.getByText("1 dari 2 warna, cukup 6 seri")).toBeInTheDocument();
    });

    it("a size without a price can't be sold", () => {
      setup({ products: [{ ...p1, variants: [{ size: "Midi", harga: 0 }] }] });
      expect(screen.getAllByText("Belum ada harga")).toHaveLength(2);
      expect(button("+ Seri D-01 Midi")).toBeDisabled();
    });

    it("a product without colors adds one piece at a time", () => {
      const inCart = { ...line("Midi", {}, "D-03"), warna: null, qty: 2 };
      const { onAddSeri } = setup({ products: [plain], cart: [inCart] });
      expect(screen.getByRole("status")).toHaveTextContent("2 pcs");
      fireEvent.click(button("Tambah 1 pcs D-03 Midi"));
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
