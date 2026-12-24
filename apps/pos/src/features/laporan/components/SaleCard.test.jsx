import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" },
}));
vi.mock("../../../shared/lib/salesUtils", () => ({
  effectiveQty: (item) => item.qty ?? 1,
  itemProfit: (item) => (item.harga - (item.hpp ?? 0)) * (item.qty ?? 1),
  formatTime: (ts) => "10:00",
  formatSaleLocationBreakdown: (sale) => {
    const adjs = (sale?.stok_adjustments ?? []).filter((a) => a.delta < 0);
    const byLoc = {};
    for (const a of adjs) byLoc[a.location] = (byLoc[a.location] ?? 0) + Math.abs(a.delta);
    const entries = Object.entries(byLoc);
    if (entries.length <= 1) return null;
    const LABELS = { gudang: "Gudang", cideng: "Cideng", tegalgubug: "Tegalgubug" };
    return entries.map(([loc, qty]) => `${LABELS[loc] ?? loc} ${qty}`).join(" · ");
  },
}));

import SaleCard from "./SaleCard";

const sale = {
  id: "s1",
  type: "sale",
  status: "synced",
  location: "gudang",
  buyer_name: "BUDI",
  buyer_hp: "081",
  created_at: "2026-07-04T03:00:00Z",
  items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 1, warna: null }],
  total: 100000,
  discount: 0,
  edit_history: [],
};

describe("SaleCard", () => {
  it("menampilkan isi setelah retur dari prop view, tapi Edit tetap memakai transaksi asli", () => {
    const onEdit = vi.fn();
    const view = {
      ...sale,
      items: [{ kode: "D-02", size: "Gamis", harga: 50000, hpp: 30000, qty: 1, warna: null }],
      total: 50000,
      retur_info: { count: 1, pcs: 1, total: 50000 },
    };
    render(
      <SaleCard
        sale={sale}
        view={view}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={onEdit}
      />,
    );
    expect(screen.getByText(/D-02/)).toBeInTheDocument();
    expect(screen.queryByText(/D-01/)).not.toBeInTheDocument();
    expect(screen.getByText(/Sudah diretur 1 pcs/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(sale);
  });

  it("tombol Surat Jalan memanggil onSuratJalan", () => {
    const onSuratJalan = vi.fn();
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onSuratJalan={onSuratJalan}
      />,
    );
    fireEvent.click(screen.getByText("Surat Jalan"));
    expect(onSuratJalan).toHaveBeenCalledWith(sale);
  });

  it("tombol Surat Jalan tidak tampil untuk transaksi retur atau tanpa handler", () => {
    const { rerender } = render(
      <SaleCard
        sale={{ ...sale, type: "retur" }}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onSuratJalan={vi.fn()}
      />,
    );
    expect(screen.queryByText("Surat Jalan")).not.toBeInTheDocument();
    rerender(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.queryByText("Surat Jalan")).not.toBeInTheDocument();
  });

  it("tombol Share Foto memanggil onFotoCantik", () => {
    const onFotoCantik = vi.fn();
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onFotoCantik={onFotoCantik}
      />,
    );
    fireEvent.click(screen.getByText("Share Foto"));
    expect(onFotoCantik).toHaveBeenCalledWith(sale);
  });

  it("renders buyer name as plain text when onBuyerClick not provided", () => {
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    const buyer = screen.getByText("BUDI");
    expect(buyer.tagName).toBe("P");
  });

  it("renders buyer name as a button when onBuyerClick provided", () => {
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onBuyerClick={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    const buyer = screen.getByText("BUDI");
    expect(buyer.tagName).toBe("BUTTON");
  });

  it("calls onBuyerClick (not onDetail) when buyer name tapped", () => {
    const onBuyerClick = vi.fn();
    const onDetail = vi.fn();
    render(
      <SaleCard
        sale={sale}
        onDetail={onDetail}
        onBuyerClick={onBuyerClick}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("BUDI"));
    expect(onBuyerClick).toHaveBeenCalledWith(sale);
    expect(onDetail).not.toHaveBeenCalled();
  });

  it("renders buyer name", () => {
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("renders total", () => {
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getAllByText(/100000/).length).toBeGreaterThan(0);
  });

  it("calls onDetail when header tapped", () => {
    const onDetail = vi.fn();
    render(
      <SaleCard
        sale={sale}
        onDetail={onDetail}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    fireEvent.click(screen.getAllByRole("button")[0]);
    expect(onDetail).toHaveBeenCalledWith(sale);
  });

  it("shows RETUR badge for retur type", () => {
    const returSale = { ...sale, type: "retur" };
    render(
      <SaleCard
        sale={returSale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("RETUR")).toBeInTheDocument();
  });

  it("shows pending badge when status=pending", () => {
    const pendingSale = { ...sale, status: "pending" };
    render(
      <SaleCard
        sale={pendingSale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText(/belum sync/)).toBeInTheDocument();
  });

  it("shows edit indicator when edit_history non-empty", () => {
    const editedSale = { ...sale, edit_history: [{ at: "2026-07-04" }] };
    render(
      <SaleCard
        sale={editedSale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("✎")).toBeInTheDocument();
  });

  it("renders location label", () => {
    render(
      <SaleCard
        sale={sale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText(/Gudang/)).toBeInTheDocument();
  });

  it("does not show location breakdown badge for single-location sale (regression)", () => {
    const singleLocSale = {
      ...sale,
      stok_adjustments: [{ kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -1 }],
    };
    render(
      <SaleCard
        sale={singleLocSale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Gudang 1/)).not.toBeInTheDocument();
  });

  it("shows location breakdown badge for multi-location (gabungan) sale", () => {
    const multiLocSale = {
      ...sale,
      stok_adjustments: [
        { kode: "D-01", size: "Midi", warna: "_", location: "gudang", delta: -4 },
        { kode: "D-01", size: "Midi", warna: "_", location: "cideng", delta: -2 },
      ],
    };
    render(
      <SaleCard
        sale={multiLocSale}
        onDetail={vi.fn()}
        onStruk={vi.fn()}
        onRetur={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("Gudang 4 · Cideng 2")).toBeInTheDocument();
  });
});
