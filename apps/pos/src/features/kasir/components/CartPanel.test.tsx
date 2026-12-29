import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("./CartItem", () => ({
  default: ({ item, onRemove, onEditWarna }) => (
    <div data-testid={`cart-item-${item.key}`} data-open={onEditWarna ? "1" : "0"}>
      <span>{item.kode}</span>
      <button onClick={onRemove} data-testid={`remove-${item.key}`}>
        hapus
      </button>
    </div>
  ),
}));
vi.mock("./BuyerInput", () => ({
  default: ({ value, onChange }) => (
    <input data-testid="buyer-input" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

import CartPanel from "./CartPanel";

const emptyCartProps: any = {
  cart: [],
  subtotal: 0,
  diskon: 0,
  total: 0,
  totalItems: 0,
  editingPrice: null,
  buyerName: "",
  buyerHp: "",
  pelangganId: null,
  onBuyerNameChange: vi.fn(),
  onBuyerSelect: vi.fn(),
  showDiskon: false,
  diskonInput: "",
  diskonMode: "rp",
  onToggleDiskon: vi.fn(),
  onRemoveDiskon: vi.fn(),
  onDiskonInputChange: vi.fn(),
  onDiskonModeChange: vi.fn(),
  onSetEditingPrice: vi.fn(),
  onSavePrice: vi.fn(),
  onUpdateQty: vi.fn(),
  onRemoveItem: vi.fn(),
  onEditWarnaItem: vi.fn(),
  onReset: vi.fn(),
  onClose: vi.fn(),
  saving: false,
  onBayar: vi.fn(),
  warnaTotalOf: () => 2,
  stokOf: () => undefined,
};

describe("CartPanel", () => {
  it("shows empty cart message when cart is empty", () => {
    render(<CartPanel {...emptyCartProps} />);
    expect(screen.getByText("Keranjang masih kosong")).toBeInTheDocument();
  });

  it("shows Bayar button", () => {
    render(<CartPanel {...emptyCartProps} />);
    expect(screen.getByText("Bayar")).toBeInTheDocument();
  });

  it("Bayar button disabled when cart is empty", () => {
    render(<CartPanel {...emptyCartProps} />);
    expect(screen.getByText("Bayar")).toBeDisabled();
  });

  it("Bayar button enabled when cart has items", () => {
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} total={100000} totalItems={1} />);
    expect(screen.getByText("Bayar")).not.toBeDisabled();
  });

  it("calls onBayar when Bayar clicked", () => {
    const onBayar = vi.fn();
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(
      <CartPanel
        {...emptyCartProps}
        cart={[item as never]}
        total={100000}
        totalItems={1}
        onBayar={onBayar}
      />,
    );
    fireEvent.click(screen.getByText("Bayar"));
    expect(onBayar).toHaveBeenCalled();
  });

  it("disables Bayar with a loading sign when saving=true", () => {
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} saving={true} total={100000} />);
    expect(screen.getByRole("button", { name: "Bayar" })).toBeDisabled();
  });

  it("renders cart items", () => {
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} total={100000} totalItems={1} />);
    expect(screen.getByTestId("cart-item-D-01-Midi")).toBeInTheDocument();
  });

  it("shows total amount", () => {
    render(<CartPanel {...emptyCartProps} total={150000} />);
    expect(screen.getByText("Rp 150000")).toBeInTheDocument();
  });

  it("shows Keranjang header", () => {
    render(<CartPanel {...emptyCartProps} />);
    expect(screen.getByText("Keranjang")).toBeInTheDocument();
  });

  it("shows how many codes and pieces are in the cart", () => {
    const line = (size: string) => ({
      key: `D-01-${size}`,
      kode: "D-01",
      size,
      harga: 100000,
      qty: 1,
      warna: null,
    });
    render(
      <CartPanel
        {...emptyCartProps}
        cart={[line("Midi") as never, line("Gamis") as never]}
        totalItems={2}
      />,
    );
    expect(screen.getByText("1 kode, 2 pcs")).toBeInTheDocument();
  });

  it("the discount row replaces the Diskon button", () => {
    const onRemoveDiskon = vi.fn();
    render(<CartPanel {...emptyCartProps} showDiskon={true} onRemoveDiskon={onRemoveDiskon} />);
    expect(screen.queryByRole("button", { name: "Diskon" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Jumlah diskon" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus diskon" }));
    expect(onRemoveDiskon).toHaveBeenCalled();
  });

  it("an item that is no longer sold can't open its colors", () => {
    const item = { key: "D-01-Midi", kode: "D-01", size: "Midi", harga: 1, qty: 1, warna: null };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} warnaTotalOf={() => undefined} />);
    expect(screen.getByTestId("cart-item-D-01-Midi")).toHaveAttribute("data-open", "0");
  });

  it("shows subtotal and diskon breakdown when diskon>0", () => {
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(
      <CartPanel
        {...emptyCartProps}
        cart={[item as never]}
        subtotal={100000}
        diskon={10000}
        total={90000}
        showDiskon={true}
      />,
    );
    expect(screen.getByText("Subtotal")).toBeInTheDocument();
    expect(screen.getByText("− Rp 10000")).toBeInTheDocument();
    expect(screen.getByText("Rp 90000")).toBeInTheDocument();
  });

  it("calls onToggleDiskon when the Diskon button is clicked (not showing diskon)", () => {
    const onToggleDiskon = vi.fn();
    render(<CartPanel {...emptyCartProps} onToggleDiskon={onToggleDiskon} />);
    fireEvent.click(screen.getByRole("button", { name: "Diskon" }));
    expect(onToggleDiskon).toHaveBeenCalled();
  });

  it("shows Kosongkan button when cart has items", () => {
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} />);
    expect(screen.getByRole("button", { name: "Kosongkan keranjang" })).toBeInTheDocument();
  });

  it("calls onReset when Kosongkan clicked", () => {
    const onReset = vi.fn();
    const item = {
      key: "D-01-Midi",
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      qty: 1,
      warna: null,
    };
    render(<CartPanel {...emptyCartProps} cart={[item as never]} onReset={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: "Kosongkan keranjang" }));
    expect(onReset).toHaveBeenCalled();
  });

  describe("Tukar Tambah", () => {
    const exchange = { originalSale: { buyer_name: "SITI" }, total: 200000 };

    it("tidak menampilkan apapun soal Tukar Tambah saat tidak ada exchange aktif", () => {
      render(<CartPanel {...emptyCartProps} />);
      expect(screen.queryByText(/Tukar Tambah/i)).not.toBeInTheDocument();
    });

    it("menampilkan baris Retur di atas Total saat exchange aktif", () => {
      const item = {
        key: "D-05-Gamis",
        kode: "D-05",
        size: "Gamis",
        harga: 210000,
        qty: 1,
        warna: null,
      };
      render(
        <CartPanel
          {...emptyCartProps}
          cart={[item as never]}
          total={10000}
          exchange={exchange as never}
        />,
      );
      expect(screen.getByText("Retur")).toBeInTheDocument();
      expect(screen.getByText(/200000/)).toBeInTheDocument();
      expect(screen.getByText("Selisih")).toBeInTheDocument();
      expect(screen.getByText("Rp 10000")).toBeInTheDocument();
    });

    it("money going back to the buyer is shown without a minus sign", () => {
      render(<CartPanel {...emptyCartProps} total={-50000} exchange={exchange as never} />);
      expect(screen.getByText("Kembalikan")).toBeInTheDocument();
      expect(screen.getByText("Rp 50000")).toBeInTheDocument();
    });

    it("tidak lagi menampilkan banner status/nama pembeli asal atau tombol Batal (sudah pindah ke KasirPage)", () => {
      render(<CartPanel {...emptyCartProps} exchange={exchange as never} />);
      expect(screen.queryByText(/SITI/)).not.toBeInTheDocument();
      expect(screen.queryByText("Batal")).not.toBeInTheDocument();
    });

    it("tombol Bayar berlabel 'Proses Tukar Tambah' saat exchange aktif", () => {
      const item = {
        key: "D-05-Gamis",
        kode: "D-05",
        size: "Gamis",
        harga: 210000,
        qty: 1,
        warna: null,
      };
      render(
        <CartPanel
          {...emptyCartProps}
          cart={[item as never]}
          total={10000}
          exchange={exchange as never}
        />,
      );
      expect(screen.getByText("Proses Tukar Tambah")).toBeInTheDocument();
      expect(screen.queryByText("Bayar")).not.toBeInTheDocument();
    });
  });
});

describe("CartPanel — Keep (belum bayar)", () => {
  const item = { key: "k1", kode: "D-01", size: "Midi", qty: 1, harga: 100000 };

  it("tombol Keep tidak muncul kalau onKeep tidak diberikan", () => {
    render(<CartPanel {...emptyCartProps} cart={[item as never]} total={100000} totalItems={1} />);
    expect(screen.queryByRole("button", { name: "Keep" })).not.toBeInTheDocument();
  });

  it("tombol Keep memanggil onKeep; disabled kalau cart kosong", () => {
    const onKeep = vi.fn();
    const { rerender } = render(<CartPanel {...emptyCartProps} onKeep={onKeep} />);
    expect(screen.getByRole("button", { name: "Keep" })).toBeDisabled();
    rerender(
      <CartPanel
        {...emptyCartProps}
        cart={[item as never]}
        total={100000}
        totalItems={1}
        onKeep={onKeep}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Keep" }));
    expect(onKeep).toHaveBeenCalledTimes(1);
  });

  it("label tombol Keep bisa diganti (mode edit keep)", () => {
    render(
      <CartPanel
        {...emptyCartProps}
        cart={[item as never]}
        total={100000}
        totalItems={1}
        onKeep={vi.fn()}
        keepLabel="Simpan Keep"
      />,
    );
    expect(screen.getByRole("button", { name: "Simpan Keep" })).toBeEnabled();
  });

  it("tombol Keep disembunyikan saat Tukar Tambah aktif", () => {
    render(
      <CartPanel
        {...emptyCartProps}
        cart={[item as never]}
        total={100000}
        totalItems={1}
        onKeep={vi.fn()}
        exchange={{ total: 50000, items: [] }}
      />,
    );
    expect(screen.queryByRole("button", { name: "Keep" })).not.toBeInTheDocument();
  });
});
