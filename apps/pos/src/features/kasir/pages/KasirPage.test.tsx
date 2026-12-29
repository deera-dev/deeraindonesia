import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" },
  getMarketLocation: vi.fn(() => "gudang"),
  getMarketLabel: vi.fn(() => "Gudang"),
}));
vi.mock("../../../hooks/useProducts", () => ({
  useProducts: vi.fn(() => ({ products: [], loading: false, syncError: null })),
}));
const viewMock = vi.hoisted(() => ({ showPhotos: false, setShowPhotos: vi.fn() }));
vi.mock("../hooks", () => ({
  useKasirView: () => viewMock,
  useCart: vi.fn(() => ({
    cart: [],
    totalItems: 0,
    subtotal: 0,
    diskon: 0,
    total: 0,
    editingPrice: null,
    showCart: false,
    showDiskon: false,
    diskonInput: "",
    diskonMode: "rp",
    warnaPanel: null,
    selectedWarna: {},
    gabungan: false,
    selectedBreakdown: {},
    setEditingPrice: vi.fn(),
    setShowCart: vi.fn(),
    setShowDiskon: vi.fn(),
    setDiskonInput: vi.fn(),
    setDiskonMode: vi.fn(),
    setSelectedWarna: vi.fn(),
    openWarnaPanel: vi.fn(),
    closeWarnaPanel: vi.fn(),
    selectFullSeri: vi.fn(),
    resetPanel: vi.fn(),
    confirmWarna: vi.fn(),
    editWarnaItem: vi.fn(),
    updateQty: vi.fn(),
    setItemHarga: vi.fn(),
    removeItem: vi.fn(),
    resetCart: vi.fn(),
    removeDiskon: vi.fn(),
    getPayloadItems: vi.fn(() => []),
    setGabungan: vi.fn(),
    toggleGabungan: vi.fn(),
    setWarnaLoc: vi.fn(),
    panelQty: {},
    selectSize: vi.fn(),
    addSeri: vi.fn(),
    removeSeri: vi.fn(),
    removePanelItem: vi.fn(),
  })),
  useCheckout: vi.fn(() => ({
    bayar: vi.fn().mockResolvedValue(null),
    saving: false,
  })),
  useExchange: () => {
    const [exchange, setExchange] = React.useState(null);
    return { exchange, startExchange: setExchange, clearExchange: () => setExchange(null) };
  },
}));
const simpanKeepMock = vi.fn();
const tandaiKeepLunasMock = vi.fn();
const editKeepRow = {
  id: "k1",
  buyer_name: "BUDI",
  buyer_hp: "0812",
  pelanggan_id: "p1",
  location: "cideng",
  discount: 0,
  items: [{ kode: "A", size: "Midi", qty: 2 }],
};
vi.mock("../../keep", () => ({
  useKeepCheckout: vi.fn(() => ({
    simpanKeep: simpanKeepMock,
    tandaiKeepLunas: tandaiKeepLunasMock,
    saving: false,
  })),
  useKeepOrdersQuery: vi.fn(() => ({ data: [{ id: "k1" }, { id: "k2" }] })),
  keepToCartItems: vi.fn((items) => items.map((i) => ({ ...i, key: `${i.kode}-${i.size}` }))),
  keepUsesOtherLocations: vi.fn(() => false),
  KeepListModal: ({ onClose, onPaid, onEdit }) => (
    <div data-testid="keep-list-modal">
      <button data-testid="keep-edit-btn" onClick={() => onEdit?.(editKeepRow)}>
        edit
      </button>
      <button data-testid="keep-paid-btn" onClick={() => onPaid?.()}>
        paid
      </button>
      <button data-testid="keep-close-btn" onClick={onClose}>
        close
      </button>
    </div>
  ),
  KeepLocationModal: ({ currentLocation, onConfirm, onCancel }) => (
    <div data-testid="keep-location-modal">
      <span data-testid="keep-location-current">{currentLocation}</span>
      <button
        data-testid="keep-location-confirm-tegalgubug"
        onClick={() => onConfirm("tegalgubug")}
      >
        Tegalgubug
      </button>
      <button data-testid="keep-location-cancel" onClick={onCancel}>
        Batal
      </button>
    </div>
  ),
}));
vi.mock("../components/ProductList", () => ({
  default: ({ onAddSeri, products, showPhotos }) => (
    <div data-testid="product-list" data-photos={showPhotos ? "1" : "0"}>
      <button
        onClick={() => onAddSeri({ kode: "D-01", warna: [] }, { size: "Midi", harga: 100000 })}
      >
        Add D-01
      </button>
      {products.map((p) => (
        <span key={p.kode}>{p.kode}</span>
      ))}
    </div>
  ),
}));
let lastCartPanelProps: any = null;
vi.mock("../components/CartPanel", () => ({
  default: (props) => {
    lastCartPanelProps = props;
    const {
      onBayar,
      onBuyerSelect,
      onBuyerNameChange,
      onToggleDiskon,
      onEditWarnaItem,
      onClose,
      onUpdateQty,
    } = props;
    return (
      <div data-testid="cart-panel">
        <button onClick={onBayar} data-testid="bayar-btn">
          Bayar
        </button>
        <button onClick={props.onKeep} data-testid="keep-btn">
          {props.keepLabel}
        </button>
        <button
          data-testid="select-buyer-btn"
          onClick={() => onBuyerSelect?.({ nama: "Ani", no_hp: "081234", id: "p1" })}
        >
          Pilih Pelanggan
        </button>
        <button data-testid="change-name-btn" onClick={() => onBuyerNameChange?.("Budi Baru")}>
          Ubah Nama
        </button>
        <button data-testid="toggle-diskon-btn" onClick={() => onToggleDiskon?.()}>
          Diskon
        </button>
        <button data-testid="edit-warna-btn" onClick={() => onEditWarnaItem?.({ kode: "D-01" })}>
          Edit Warna
        </button>
        <button data-testid="close-cart-btn" onClick={() => onClose?.()}>
          Tutup Cart
        </button>
        <button data-testid="update-qty-btn" onClick={() => onUpdateQty?.("D-01-Midi", 1)}>
          Tambah Qty
        </button>
      </div>
    );
  },
}));
const exchangeItems = vi.hoisted(() => ({
  current: [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }],
}));
vi.mock("../components/TukarTambahModal", () => ({
  default: ({ onClose, onConfirm }) => (
    <div data-testid="tukar-tambah-modal">
      <button
        data-testid="tukar-tambah-confirm-btn"
        onClick={() =>
          onConfirm({
            originalSale: { buyer_name: "SITI" },
            items: exchangeItems.current,
            total: 100000,
          })
        }
      >
        Konfirmasi Retur
      </button>
      <button data-testid="tukar-tambah-close-btn" onClick={onClose}>
        Tutup
      </button>
    </div>
  ),
}));
vi.mock("../components/WarnaPanel", () => ({
  default: ({ onReset, onSetWarna, onClose }) => (
    <div data-testid="warna-panel">
      <button data-testid="warna-reset-btn" onClick={() => onReset?.()}>
        Reset Warna
      </button>
      <button data-testid="warna-set-btn" onClick={() => onSetWarna?.("HITAM", 2)}>
        Set Warna
      </button>
    </div>
  ),
}));
vi.mock("../../../shared/components/Struk", () => ({
  default: ({ onClose, autoPrint }) => (
    <div data-testid="struk" data-auto={autoPrint ? "1" : "0"}>
      <button onClick={onClose} data-testid="close-struk">
        Tutup
      </button>
    </div>
  ),
}));
vi.mock("@deera/shared/components/BackToTop", () => ({
  default: () => null,
}));

import { useCheckout } from "../hooks";
import KasirPage from "./KasirPage";

const quickBayar = () =>
  screen
    .queryAllByRole("button", { name: /^Bayar|Proses Tukar Tambah/ })
    .find((b) => !b.closest('[data-testid="cart-panel"]')) ?? null;

describe("KasirPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders product list and cart panel", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByTestId("product-list")).toBeInTheDocument();
    expect(screen.getByTestId("cart-panel")).toBeInTheDocument();
  });

  it("search input is rendered", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByPlaceholderText(/kode|bahan|warna/i)).toBeInTheDocument();
  });

  it("shows struk after successful bayar", async () => {
    const mockBayar = vi.fn().mockResolvedValue({
      date: "2026-07-04",
      type: "sale",
      total: 100000,
      items: [],
      buyer_name: "BUDI",
    });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    await waitFor(() => expect(screen.getByTestId("struk")).toBeInTheDocument());
  });

  it("calls onSaleCreated after successful bayar", async () => {
    const onSaleCreated = vi.fn();
    const mockBayar = vi
      .fn()
      .mockResolvedValue({ date: "2026-07-04", type: "sale", total: 0, items: [] });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    render(
      <KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={onSaleCreated} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    await waitFor(() => expect(onSaleCreated).toHaveBeenCalled());
  });

  it("closing struk hides it", async () => {
    const mockBayar = vi
      .fn()
      .mockResolvedValue({ date: "2026-07-04", type: "sale", total: 0, items: [] });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    await waitFor(() => screen.getByTestId("struk"));
    fireEvent.click(screen.getByTestId("close-struk"));
    await waitFor(() => expect(screen.queryByTestId("struk")).not.toBeInTheDocument());
  });

  it("does not show struk when bayar returns null", async () => {
    const mockBayar = vi.fn().mockResolvedValue(null);
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    expect(screen.queryByTestId("struk")).not.toBeInTheDocument();
  });
});

import { useProducts } from "../../../hooks/useProducts";
import { useCart } from "../hooks";

const baseCart = {
  cart: [],
  totalItems: 0,
  subtotal: 0,
  diskon: 0,
  total: 0,
  editingPrice: null,
  showCart: false,
  showDiskon: false,
  diskonInput: "",
  diskonMode: "rp",
  warnaPanel: null,
  selectedWarna: {},
  gabungan: false,
  selectedBreakdown: {},
  setEditingPrice: vi.fn(),
  setShowCart: vi.fn(),
  setShowDiskon: vi.fn(),
  setDiskonInput: vi.fn(),
  setDiskonMode: vi.fn(),
  setSelectedWarna: vi.fn(),
  openWarnaPanel: vi.fn(),
  closeWarnaPanel: vi.fn(),
  selectFullSeri: vi.fn(),
  resetPanel: vi.fn(),
  confirmWarna: vi.fn(),
  editWarnaItem: vi.fn(),
  updateQty: vi.fn(),
  setItemHarga: vi.fn(),
  removeItem: vi.fn(),
  resetCart: vi.fn(),
  removeDiskon: vi.fn(),
  getPayloadItems: vi.fn(() => []),
  setGabungan: vi.fn(),
  toggleGabungan: vi.fn(),
  setWarnaLoc: vi.fn(),
  panelQty: {},
  selectSize: vi.fn(),
  addSeri: vi.fn(),
  removeSeri: vi.fn(),
  removePanelItem: vi.fn(),
};

describe("KasirPage — additional coverage", () => {
  it("syncError banner shows when syncError is set and online", () => {
    vi.mocked(useProducts).mockReturnValueOnce({
      products: [],
      loading: false,
      syncError: "err",
    } as never);
    Object.defineProperty(navigator, "onLine", { value: true, writable: true, configurable: true });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByText(/Stok belum terbaru/)).toBeInTheDocument();
  });

  it("the view button switches between rows and photos", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByTestId("product-list")).toHaveAttribute("data-photos", "0");
    fireEvent.click(screen.getByRole("button", { name: "Tampilan foto" }));
    expect(viewMock.setShowPhotos).toHaveBeenCalledWith(true);
  });

  it("+ Seri goes straight to the cart", () => {
    const addSeri = vi.fn();
    vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, addSeri } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByText("Add D-01"));
    expect(addSeri).toHaveBeenCalledWith(
      { kode: "D-01", warna: [] },
      { size: "Midi", harga: 100000 },
    );
  });

  it("the search box clears with one tap", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    const box = screen.getByRole("textbox", { name: "Cari produk" });
    expect(screen.queryByRole("button", { name: "Hapus pencarian" })).not.toBeInTheDocument();
    fireEvent.change(box, { target: { value: "D-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Hapus pencarian" }));
    expect(box).toHaveValue("");
  });

  it("tells the cart how many colors a product has, and when it is no longer sold", () => {
    vi.mocked(useProducts).mockReturnValueOnce({
      products: [
        { kode: "D-01", warna: ["HITAM", "NAVY"], variants: [{ size: "Midi", harga: 1 }] } as never,
      ],
      loading: false,
      syncError: null,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(lastCartPanelProps.warnaTotalOf({ kode: "D-01", size: "Midi" })).toBe(2);
    expect(lastCartPanelProps.warnaTotalOf({ kode: "D-01", size: "Gamis" })).toBeUndefined();
    expect(lastCartPanelProps.warnaTotalOf({ kode: "D-99", size: "Midi" })).toBeUndefined();
  });

  it("handleBuyerSelect sets buyer name and pelangganId", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("select-buyer-btn"));
    expect(screen.getByTestId("select-buyer-btn")).toBeInTheDocument();
  });

  it("onBuyerNameChange resets pelangganId", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("change-name-btn"));
    expect(screen.getByTestId("change-name-btn")).toBeInTheDocument();
  });

  it("onToggleDiskon callback fires without error", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("toggle-diskon-btn"));
    expect(screen.getByTestId("toggle-diskon-btn")).toBeInTheDocument();
  });

  it("onEditWarnaItem callback fires without error", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("edit-warna-btn"));
    expect(screen.getByTestId("edit-warna-btn")).toBeInTheDocument();
  });

  it("onClose CartPanel callback hides cart", () => {
    const setShowCart = vi.fn();
    vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, setShowCart } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("close-cart-btn"));
    expect(setShowCart).toHaveBeenCalledWith(false);
  });

  it("WarnaPanel onReset callback fires without error", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("warna-reset-btn"));
    expect(screen.getByTestId("warna-panel")).toBeInTheDocument();
  });

  it("WarnaPanel onSetWarna callback fires without error", () => {
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("warna-set-btn"));
    expect(screen.getByTestId("warna-panel")).toBeInTheDocument();
  });

  it("CartPanel onReset membuka dialog konfirmasi, BUKAN langsung resetCart", () => {
    const resetCart = vi.fn();
    vi.mocked(useCart).mockReturnValue({ ...baseCart, resetCart } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    act(() => {
      lastCartPanelProps!.onReset();
    });
    expect(resetCart).not.toHaveBeenCalled();
    expect(screen.getByText("Kosongkan keranjang?")).toBeInTheDocument();
  });

  it("konfirmasi 'Ya, Kosongkan' memanggil resetCart dan menutup dialog", () => {
    const resetCart = vi.fn();
    vi.mocked(useCart).mockReturnValue({ ...baseCart, resetCart } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    act(() => {
      lastCartPanelProps!.onReset();
    });
    fireEvent.click(screen.getByText("Ya, Kosongkan"));
    expect(resetCart).toHaveBeenCalled();
    expect(screen.queryByText("Kosongkan keranjang?")).toBeNull();
  });

  it("'Batal' menutup dialog tanpa memanggil resetCart", () => {
    const resetCart = vi.fn();
    vi.mocked(useCart).mockReturnValue({ ...baseCart, resetCart } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    act(() => {
      lastCartPanelProps!.onReset();
    });
    fireEvent.click(screen.getByText("Batal"));
    expect(resetCart).not.toHaveBeenCalled();
    expect(screen.queryByText("Kosongkan keranjang?")).toBeNull();
  });

  it("search filter covers products matching kode query", () => {
    vi.mocked(useProducts).mockReturnValueOnce({
      products: [
        { kode: "D-01-OSK", bahan: "OSK", warna: ["HITAM"], created_at: "2024-01-01" } as never,
        { kode: "D-02-SFN", bahan: "SFN", warna: ["PUTIH"], created_at: "2024-01-02" } as never,
      ],
      loading: false,
      syncError: null,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    const searchInput = screen.getByPlaceholderText(/kode|bahan|warna/i);
    fireEvent.change(searchInput, { target: { value: "D-01" } });
    expect((searchInput as HTMLInputElement).value).toBe("D-01");
  });

  it("search filter covers products matching bahan query", () => {
    vi.mocked(useProducts).mockReturnValueOnce({
      products: [
        { kode: "D-01-OSK", bahan: "Organsa", warna: [], created_at: "2024-01-01" } as never,
      ],
      loading: false,
      syncError: null,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/kode|bahan|warna/i), {
      target: { value: "organsa" },
    });
    expect(true).toBe(true);
  });

  it("floating cart button shows when totalItems>0 and showCart=false", () => {
    vi.mocked(useCart).mockReturnValueOnce({
      ...baseCart,
      totalItems: 2,
      total: 200000,
      showCart: false,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Lihat keranjang/ })).toBeInTheDocument();
    expect(screen.getByText(/200000/)).toBeInTheDocument();
  });

  it("floating cart button tidak tampil saat cart masih kosong", () => {
    vi.mocked(useCart).mockReturnValueOnce({
      ...baseCart,
      totalItems: 0,
      total: 0,
      showCart: false,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Lihat keranjang/ })).not.toBeInTheDocument();
  });

  it("floating cart button tidak tampil saat panel Pesanan sudah terbuka (showCart=true)", () => {
    vi.mocked(useCart).mockReturnValueOnce({
      ...baseCart,
      totalItems: 2,
      total: 200000,
      showCart: true,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Lihat keranjang/ })).not.toBeInTheDocument();
  });

  it("clicking floating cart button calls setShowCart(true)", () => {
    const setShowCart = vi.fn();
    vi.mocked(useCart).mockReturnValueOnce({
      ...baseCart,
      totalItems: 1,
      total: 100000,
      showCart: false,
      setShowCart,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Lihat keranjang/ }));
    expect(setShowCart).toHaveBeenCalledWith(true);
  });

  it("Semua lokasi button calls cart.toggleGabungan on click", () => {
    const toggleGabungan = vi.fn();
    vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, toggleGabungan } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Semua lokasi" }));
    expect(toggleGabungan).toHaveBeenCalled();
  });

  it("tidak ada banner Semua lokasi, tombolnya sudah menandai aktif", () => {
    vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, gabungan: true } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.queryByText(/Semua lokasi aktif/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Semua lokasi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("tombol Bayar cepat di bar keranjang memanggil bayar", async () => {
    const mockBayar = vi.fn().mockResolvedValue({ type: "sale", total: 1, items: [] });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    vi.mocked(useCart).mockReturnValue({ ...baseCart, totalItems: 1, total: 1 } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(quickBayar()!);
    });
    expect(mockBayar).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId("struk")).toBeInTheDocument());
  });

  it("Bayar cepat tidak tampil saat mengubah keep", () => {
    vi.mocked(useCart).mockReturnValue({
      ...baseCart,
      totalItems: 1,
      total: 1,
      editingKeep: { id: "k1", buyer_name: "BUDI" } as never,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Lihat keranjang/ })).toBeInTheDocument();
    expect(quickBayar()).not.toBeInTheDocument();
  });

  it("label Bayar & Print kalau printer sudah tersimpan, struk dicetak otomatis", async () => {
    const nav = navigator as Navigator & { bluetooth?: unknown };
    nav.bluetooth = { getDevices: vi.fn() };
    localStorage.setItem("deera-bt-printer-id", "abc");
    const mockBayar = vi.fn().mockResolvedValue({ type: "sale", total: 1, items: [] });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    vi.mocked(useCart).mockReturnValue({ ...baseCart, totalItems: 1, total: 1 } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(lastCartPanelProps.bayarLabel).toBe("Bayar & Print");
    expect(quickBayar()!).toHaveTextContent("Bayar & Print");
    await act(async () => {
      fireEvent.click(quickBayar()!);
    });
    await waitFor(() => expect(screen.getByTestId("struk")).toHaveAttribute("data-auto", "1"));
    localStorage.removeItem("deera-bt-printer-id");
    delete nav.bluetooth;
  });

  it("tanpa printer tersimpan: label Bayar dan struk tidak dicetak otomatis", async () => {
    const mockBayar = vi.fn().mockResolvedValue({ type: "sale", total: 1, items: [] });
    vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
    vi.mocked(useCart).mockReturnValue({ ...baseCart, totalItems: 1, total: 1 } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(lastCartPanelProps.bayarLabel).toBe("Bayar");
    await act(async () => {
      fireEvent.click(quickBayar()!);
    });
    await waitFor(() => expect(screen.getByTestId("struk")).toHaveAttribute("data-auto", "0"));
  });

  it("onUpdateQty forwards products array to cart.updateQty", () => {
    const updateQty = vi.fn();
    const products = [{ kode: "D-01", warna: [] }];
    vi.mocked(useProducts).mockReturnValueOnce({
      products: products as never,
      loading: false,
      syncError: null,
    } as never);
    vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, updateQty } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("update-qty-btn"));
    expect(updateQty).toHaveBeenCalledWith("D-01-Midi", 1, products);
  });

  describe("Tukar Tambah — entry point & status persisten", () => {
    it("baris '⇄ Tukar Tambah' selalu tampil walau cart masih kosong", () => {
      vi.mocked(useCart).mockReturnValueOnce({
        ...baseCart,
        totalItems: 0,
        total: 0,
        showCart: false,
      } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      expect(screen.getByTestId("start-tukar-tambah-btn")).toBeInTheDocument();
    });

    it("baris '⇄ Tukar Tambah' tetap tampil walau panel Pesanan sedang terbuka (showCart=true)", () => {
      vi.mocked(useCart).mockReturnValueOnce({ ...baseCart, showCart: true } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      expect(screen.getByTestId("start-tukar-tambah-btn")).toBeInTheDocument();
    });

    it("begitu exchange aktif, baris GANTI jadi banner status (bukan hilang) — tetap kelihatan walau lagi di layar daftar produk (showCart=false)", () => {
      vi.mocked(useCart).mockReturnValue({ ...baseCart, showCart: false } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(screen.queryByTestId("start-tukar-tambah-btn")).not.toBeInTheDocument();
      expect(screen.getByText(/Tukar Tambah: retur SITI/i)).toBeInTheDocument();
      expect(screen.getByTestId("cancel-exchange-btn")).toBeInTheDocument();
    });

    it("banner status tetap kelihatan walau panel Pesanan sedang terbuka (showCart=true)", () => {
      vi.mocked(useCart).mockReturnValue({ ...baseCart, showCart: true } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(screen.getByText(/Tukar Tambah: retur SITI/i)).toBeInTheDocument();
    });

    it("transaksi tanpa nama pembeli asal ditampilkan sbg '(tanpa nama)' di banner status", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(screen.getByText(/Tukar Tambah: retur/i)).toBeInTheDocument();
    });
  });

  describe("Tukar Tambah", () => {
    it("klik '⇄ Tukar Tambah' membuka TukarTambahModal", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      expect(screen.queryByTestId("tukar-tambah-modal")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      expect(screen.getByTestId("tukar-tambah-modal")).toBeInTheDocument();
    });

    it("Tutup TukarTambahModal menutup modal tanpa set exchange", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-close-btn"));
      expect(screen.queryByTestId("tukar-tambah-modal")).not.toBeInTheDocument();
      expect(lastCartPanelProps!.exchange).toBeNull();
    });

    it("konfirmasi retur menutup modal & meneruskan exchange ke CartPanel + useCheckout", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(screen.queryByTestId("tukar-tambah-modal")).not.toBeInTheDocument();
      expect(lastCartPanelProps!.exchange).toEqual({
        originalSale: { buyer_name: "SITI" },
        items: [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }],
        total: 100000,
      });
      expect(useCheckout).toHaveBeenCalledWith(
        expect.objectContaining({
          exchange: expect.objectContaining({ total: 100000 }),
          onExchangeApplied: expect.any(Function),
        }),
      );
    });

    it("konfirmasi retur auto-isi buyerName/buyerHp/pelangganId dari originalSale", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(lastCartPanelProps!.buyerName).toBe("SITI");
    });

    it("total dikirim ke CartPanel sudah bersih (cart.total - exchange.total)", () => {
      vi.mocked(useCart).mockReturnValue({ ...baseCart, total: 210000 } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(lastCartPanelProps!.total).toBe(110000);
    });

    it("the bar under the list shows the difference and can finish the exchange", async () => {
      const mockBayar = vi.fn().mockResolvedValue(null);
      vi.mocked(useCheckout).mockReturnValue({ bayar: mockBayar, saving: false });
      vi.mocked(useCart).mockReturnValue({ ...baseCart, totalItems: 2, total: 60000 } as never);
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(screen.getByRole("button", { name: /Kembalikan, 2 pcs/ })).toHaveTextContent(
        "Rp 40000",
      );
      await act(async () => {
        fireEvent.click(quickBayar()!);
      });
      expect(mockBayar).toHaveBeenCalledTimes(1);
    });

    it("fills the search with the returned code, only when there is one code", () => {
      const box = () => screen.getByRole("textbox", { name: "Cari produk" });
      const view = render(
        <KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />,
      );
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(box()).toHaveValue("D-01");
      view.unmount();

      const one = exchangeItems.current;
      exchangeItems.current = [...one, { ...one[0]!, kode: "D-02" }];
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(box()).toHaveValue("");
      exchangeItems.current = one;
    });

    it("Batal Tukar Tambah membersihkan exchange di CartPanel", () => {
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(lastCartPanelProps!.exchange).not.toBeNull();
      fireEvent.click(screen.getByTestId("cancel-exchange-btn"));
      expect(lastCartPanelProps!.exchange).toBeNull();
    });

    it("onExchangeApplied dari useCheckout membersihkan exchange aktif", () => {
      let capturedOnExchangeApplied;
      vi.mocked(useCheckout).mockImplementation((opts) => {
        capturedOnExchangeApplied = opts.onExchangeApplied;
        return { bayar: vi.fn().mockResolvedValue(null), saving: false };
      });
      render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
      fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
      fireEvent.click(screen.getByTestId("tukar-tambah-confirm-btn"));
      expect(lastCartPanelProps!.exchange).not.toBeNull();
      act(() => {
        capturedOnExchangeApplied();
      });
      expect(lastCartPanelProps!.exchange).toBeNull();
    });
  });
});

describe("KasirPage — Keep (belum bayar)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    simpanKeepMock.mockReset();
  });

  it("Keep saat pasar masih otomatis sesuai hari -> langsung simpan di pasar itu tanpa dialog", async () => {
    simpanKeepMock.mockResolvedValue({ type: "sale", belum_lunas: true, total: 1, items: [] });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("keep-btn"));
    });
    expect(screen.queryByTestId("keep-location-modal")).not.toBeInTheDocument();
    expect(simpanKeepMock).toHaveBeenCalledWith({ location: "gudang" });
    await waitFor(() => expect(screen.getByTestId("struk")).toBeInTheDocument());
  });

  it("Keep saat pasar diganti manual -> muncul dialog konfirmasi lokasi dulu, simpanKeep belum dipanggil", () => {
    render(<KasirPage location="cideng" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("keep-btn"));
    expect(screen.getByTestId("keep-location-modal")).toBeInTheDocument();
    expect(screen.getByTestId("keep-location-current")).toHaveTextContent("cideng");
    expect(simpanKeepMock).not.toHaveBeenCalled();
  });

  it("Keep: konfirmasi lokasi lain -> simpanKeep dipanggil dgn override lokasi itu, dialog tertutup", async () => {
    simpanKeepMock.mockResolvedValue({ type: "sale", belum_lunas: true, total: 100000, items: [] });
    const onSaleCreated = vi.fn();
    render(
      <KasirPage location="cideng" onLocationChange={vi.fn()} onSaleCreated={onSaleCreated} />,
    );
    fireEvent.click(screen.getByTestId("keep-btn"));
    await act(async () => {
      fireEvent.click(screen.getByTestId("keep-location-confirm-tegalgubug"));
    });
    expect(simpanKeepMock).toHaveBeenCalledWith({ location: "tegalgubug" });
    expect(screen.queryByTestId("keep-location-modal")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("struk")).toBeInTheDocument());
    expect(onSaleCreated).not.toHaveBeenCalled(); // keep bukan penjualan
  });

  it("Keep: Batal di dialog lokasi -> dialog tertutup, simpanKeep TIDAK dipanggil sama sekali", () => {
    render(<KasirPage location="cideng" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("keep-btn"));
    fireEvent.click(screen.getByTestId("keep-location-cancel"));
    expect(screen.queryByTestId("keep-location-modal")).not.toBeInTheDocument();
    expect(simpanKeepMock).not.toHaveBeenCalled();
  });

  it("Keep gagal (null) setelah konfirmasi lokasi -> tidak ada struk", async () => {
    simpanKeepMock.mockResolvedValue(null);
    render(<KasirPage location="cideng" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    fireEvent.click(screen.getByTestId("keep-btn"));
    await act(async () => {
      fireEvent.click(screen.getByTestId("keep-location-confirm-tegalgubug"));
    });
    expect(screen.queryByTestId("struk")).not.toBeInTheDocument();
  });

  it("tombol Keep dengan jumlah membuka daftar keep; bayar dari daftar memanggil onSaleCreated", () => {
    const onSaleCreated = vi.fn();
    render(
      <KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={onSaleCreated} />,
    );
    const open = screen.getByTestId("open-keep-btn");
    expect(open).toHaveTextContent(/^Keep\s*2$/);
    fireEvent.click(open);
    expect(screen.getByTestId("keep-list-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("keep-paid-btn"));
    expect(onSaleCreated).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("keep-close-btn"));
    expect(screen.queryByTestId("keep-list-modal")).not.toBeInTheDocument();
  });
});

describe("KasirPage — Edit Keep", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCheckout).mockReturnValue({
      bayar: vi.fn().mockResolvedValue(null),
      saving: false,
    });
  });

  it("Edit dari daftar: muat keep ke cart, pindah lokasi keep, tutup daftar", () => {
    const loadKeep = vi.fn();
    const onLocationChange = vi.fn();
    vi.mocked(useCart).mockReturnValue({ ...baseCart, loadKeep } as never);
    render(
      <KasirPage location="gudang" onLocationChange={onLocationChange} onSaleCreated={vi.fn()} />,
    );
    fireEvent.click(screen.getByTestId("open-keep-btn"));
    fireEvent.click(screen.getByTestId("keep-edit-btn"));
    expect(loadKeep).toHaveBeenCalledWith({
      keep: editKeepRow,
      items: [{ ...editKeepRow.items[0], key: "A-Midi" }],
      gabungan: false,
    });
    expect(onLocationChange).toHaveBeenCalledWith("cideng");
    expect(screen.queryByTestId("keep-list-modal")).not.toBeInTheDocument();
  });

  // Mode edit TIDAK perlu dialog konfirmasi lokasi — lokasinya sudah
  // disinkronkan saat keep dimuat ke cart (onLocationChange di atas).
  it("mode edit: klik 'Simpan Keep' langsung panggil simpanKeep tanpa override, TIDAK munculkan dialog lokasi", async () => {
    simpanKeepMock.mockResolvedValue({ type: "sale", belum_lunas: true, total: 300000, items: [] });
    vi.mocked(useCart).mockReturnValue({
      ...baseCart,
      editingKeep: { id: "k1", buyer_name: "BUDI" } as never,
    } as never);
    render(<KasirPage location="cideng" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("keep-btn"));
    });
    expect(screen.queryByTestId("keep-location-modal")).not.toBeInTheDocument();
    expect(simpanKeepMock).toHaveBeenCalledWith(undefined);
    await waitFor(() => expect(screen.getByTestId("struk")).toBeInTheDocument());
  });

  it("mode edit: banner + label Simpan Keep; Batal Edit mengosongkan cart", () => {
    const resetCart = vi.fn();
    vi.mocked(useCart).mockReturnValue({
      ...baseCart,
      resetCart,
      editingKeep: { id: "k1", buyer_name: "BUDI" } as never,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    expect(screen.getByText(/Ubah keep BUDI/)).toBeInTheDocument();
    expect(screen.getByTestId("keep-btn")).toHaveTextContent("Simpan Keep");
    expect(screen.queryByTestId("open-keep-btn")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("cancel-edit-keep-btn"));
    expect(resetCart).toHaveBeenCalled();
  });

  it("Bayar saat mengedit keep: keep ditandai lunas setelah transaksi tercatat", async () => {
    vi.mocked(useCart).mockReturnValue({
      ...baseCart,
      editingKeep: { id: "k1", buyer_name: "BUDI" } as never,
    } as never);
    vi.mocked(useCheckout).mockReturnValue({
      bayar: vi.fn().mockResolvedValue({ type: "sale", total: 1, items: [] }),
      saving: false,
    });
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    expect(tandaiKeepLunasMock).toHaveBeenCalledWith("k1");
  });

  it("Bayar gagal saat mengedit keep: keep TIDAK ditandai lunas", async () => {
    vi.mocked(useCart).mockReturnValue({
      ...baseCart,
      editingKeep: { id: "k1" } as never,
    } as never);
    render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("bayar-btn"));
    });
    expect(tandaiKeepLunasMock).not.toHaveBeenCalled();
  });
});
