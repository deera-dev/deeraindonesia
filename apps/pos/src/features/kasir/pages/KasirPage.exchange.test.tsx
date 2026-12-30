import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const products = [
  {
    kode: "D-02",
    warna: [],
    variants: [{ size: "Midi", harga: 150000 }],
    created_at: "2026-12-01",
  },
];
vi.mock("../../../hooks/useProducts", () => ({
  useProducts: () => ({ products, loading: false, syncError: null }),
}));
vi.mock("../../penjualan", () => ({
  useCreateSale: () => vi.fn(),
  useCreateRetur: () => vi.fn(),
  useRecentSales: () => ({ recentSales: [], reloadRecent: vi.fn() }),
  isSaleSynced: vi.fn().mockResolvedValue(true),
  newClientRef: () => "ref-exchange",
  isSaleUnchanged: vi.fn().mockResolvedValue(true),
}));
vi.mock("../../pelanggan", () => ({ searchPelanggan: vi.fn(), addPelanggan: vi.fn() }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "kasir@test.com" } }),
  displayName: () => "Kasir",
}));
vi.mock("../../../shared/hooks/useTransactionNotification", () => ({
  useTransactionNotification: () => ({ notifyTransaction: vi.fn() }),
}));
vi.mock("../../keep", () => ({
  useKeepCheckout: () => ({ simpanKeep: vi.fn(), tandaiKeepLunas: vi.fn(), saving: false }),
  useKeepOrdersQuery: () => ({ data: [] }),
  keepToCartItems: (items) => items,
  keepUsesOtherLocations: () => false,
  KeepListModal: () => null,
  KeepLocationModal: () => null,
}));
vi.mock("../components/ProductList", () => ({
  default: ({ onAddSeri }) => (
    <button onClick={() => onAddSeri(products[0], products[0].variants[0])}>add product</button>
  ),
}));
vi.mock("../components/CartPanel", () => ({
  default: ({ total, buyerName, exchange, onReset }) => (
    <div>
      <span data-testid="total">{total}</span>
      <span data-testid="buyer">{buyerName}</span>
      <span data-testid="exchange">{exchange?.total ?? "none"}</span>
      <button onClick={onReset}>clear cart</button>
    </div>
  ),
}));
vi.mock("../components/WarnaPanel", () => ({ default: () => null }));
vi.mock("../components/TukarTambahModal", () => ({
  default: ({ onConfirm }) => (
    <button
      onClick={() =>
        onConfirm({
          originalSale: { id: 4, buyer_name: "SITI", pelanggan_id: "p1", items: [], discount: 0 },
          items: [{ kode: "D-01", size: "Midi", harga: 100000, qty: 1 }],
          total: 100000,
        })
      }
    >
      confirm return
    </button>
  ),
}));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));

import { useKasirDraftStore } from "../store";
import KasirPage from "./KasirPage";

function open() {
  return render(<KasirPage location="gudang" onLocationChange={vi.fn()} onSaleCreated={vi.fn()} />);
}

function startExchangeWithNewItem() {
  const page = open();
  fireEvent.click(screen.getByTestId("start-tukar-tambah-btn"));
  fireEvent.click(screen.getByText("confirm return"));
  fireEvent.click(screen.getByText("add product"));
  return page;
}

beforeEach(() => {
  useKasirDraftStore.getState().resetDraft();
  localStorage.clear();
});

describe("KasirPage, Tukar Tambah with the real draft store", () => {
  it("keeps the return credit and the buyer after leaving Kasir and coming back", () => {
    const page = startExchangeWithNewItem();
    expect(screen.getByTestId("total")).toHaveTextContent("50000");
    page.unmount();
    open();
    expect(screen.getByTestId("exchange")).toHaveTextContent("100000");
    expect(screen.getByTestId("total")).toHaveTextContent(/^50000$/);
    expect(screen.getByTestId("buyer")).toHaveTextContent("SITI");
    expect(screen.getByText(/Tukar Tambah: retur SITI/)).toBeInTheDocument();
  });

  it("keeps the return credit after a reload", async () => {
    const page = startExchangeWithNewItem();
    page.unmount();
    const saved = localStorage.getItem("pos_kasir_draft_v1") as string;
    useKasirDraftStore.setState({ cart: [], exchange: null });
    localStorage.setItem("pos_kasir_draft_v1", saved);
    await useKasirDraftStore.persist.rehydrate();
    open();
    expect(screen.getByTestId("total")).toHaveTextContent(/^50000$/);
  });

  it("opens a draft saved by the previous version, which has no exchange", async () => {
    localStorage.setItem(
      "pos_kasir_draft_v1",
      JSON.stringify({
        state: {
          cart: [],
          showDiskon: false,
          diskonInput: "",
          diskonMode: "rp",
          editingKeep: null,
        },
        version: 0,
      }),
    );
    await useKasirDraftStore.persist.rehydrate();
    open();
    expect(screen.getByTestId("exchange")).toHaveTextContent("none");
  });

  it("clearing the cart says so, and drops the credit and the buyer for the next customer", () => {
    startExchangeWithNewItem();
    fireEvent.click(screen.getByText("clear cart"));
    expect(screen.getByText(/Potongan Tukar Tambah/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ya, Kosongkan"));
    expect(screen.getByTestId("exchange")).toHaveTextContent("none");
    expect(screen.getByTestId("buyer")).toHaveTextContent(/^$/);
  });

  it("Batal removes the credit for good", () => {
    const page = startExchangeWithNewItem();
    fireEvent.click(screen.getByTestId("cancel-exchange-btn"));
    page.unmount();
    open();
    expect(screen.getByTestId("total")).toHaveTextContent(/^150000$/);
  });
});
