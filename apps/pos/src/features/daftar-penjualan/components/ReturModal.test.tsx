import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  LOCATION_LABELS: { gudang: "Gudang" },
}));

import ReturModal from "./ReturModal";

const sale = {
  id: "s1",
  type: "sale",
  location: "gudang",
  items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 2, warna: null }],
};

describe("ReturModal", () => {
  it("shows Retur Barang header", () => {
    render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />);
    expect(screen.getByText("Retur Barang")).toBeInTheDocument();
  });

  it("shows item kode", () => {
    render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />);
    expect(screen.getByText(/D-01/)).toBeInTheDocument();
  });

  it("calls onClose when Tutup clicked", () => {
    const onClose = vi.fn();
    render(<ReturModal sale={sale} onClose={onClose} onConfirm={vi.fn()} saving={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("Konfirmasi Retur button disabled when no items selected", () => {
    render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />);
    const btn = screen.getByText(/Konfirmasi Retur/i);
    expect(btn).toBeDisabled();
  });

  it("calls onConfirm after incrementing qty with + button", () => {
    const onConfirm = vi.fn();
    render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={onConfirm} saving={false} />);
    const plusBtns = screen.getAllByLabelText(/^Tambah/);
    fireEvent.click(plusBtns[0]);
    fireEvent.click(screen.getByText(/Konfirmasi Retur/i));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("locks confirming and closing while saving", () => {
    const onClose = vi.fn();
    render(<ReturModal sale={sale} onClose={onClose} onConfirm={vi.fn()} saving={true} />);
    expect(screen.getByRole("button", { name: "Konfirmasi Retur" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("warna item: shows warna list", () => {
    const saleWarna = {
      ...sale,
      items: [
        {
          kode: "D-01",
          size: "Midi",
          harga: 100000,
          hpp: 80000,
          warna: [
            { nama: "HITAM", qty: 2 },
            { nama: "MERAH", qty: 1 },
          ],
        },
      ],
    };
    render(<ReturModal sale={saleWarna} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("Semua fills every color of the code, Kosongkan empties it", () => {
    const onConfirm = vi.fn();
    const warna = [
      { nama: "HITAM", qty: 2 },
      { nama: "MERAH", qty: 1 },
    ];
    const saleWarna = { ...sale, items: [{ ...sale.items[0], qty: null, warna }] };
    render(<ReturModal sale={saleWarna} onClose={vi.fn()} onConfirm={onConfirm} saving={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Semua" }));
    expect(screen.getByRole("status")).toHaveTextContent("Total retur, 3 pcsRp 300000");
    fireEvent.click(screen.getByRole("button", { name: "Konfirmasi Retur" }));
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({ items: [expect.objectContaining({ warna })], total: 300000 }),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Kosongkan" }));
    expect(screen.getByRole("button", { name: "Konfirmasi Retur" })).toBeDisabled();
  });

  it("a typed amount never goes above what was bought", () => {
    const onConfirm = vi.fn();
    render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={onConfirm} saving={false} />);
    fireEvent.change(screen.getByLabelText("Jumlah D-01 Midi"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Konfirmasi Retur" }));
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({ items: [expect.objectContaining({ qty: 2 })], total: 200000 }),
    ]);
  });

  describe("diskon transaksi asal dialokasikan proporsional ke retur", () => {
    const saleWithDiscount = {
      id: "s2",
      type: "sale",
      location: "gudang",
      discount: 40000,
      items: [{ kode: "D-33", size: "Midi", harga: 140000, hpp: 100000, qty: 1, warna: null }],
    };

    it("onConfirm menerima returTotal & item.harga yg SUDAH bersih (dikurangi proporsi diskon), bukan harga kotor", () => {
      const onConfirm = vi.fn();
      render(
        <ReturModal
          sale={saleWithDiscount}
          onClose={vi.fn()}
          onConfirm={onConfirm}
          saving={false}
        />,
      );
      fireEvent.click(screen.getAllByLabelText(/^Tambah/)[0]);
      fireEvent.click(screen.getByText(/Konfirmasi Retur/i));
      expect(onConfirm).toHaveBeenCalledWith([
        expect.objectContaining({
          items: [expect.objectContaining({ harga: 100000, qty: 1 })],
          total: 100000,
        }),
      ]);
    });

    it("footer 'Total retur' menampilkan nilai bersih (100000), bukan harga kotor (140000)", () => {
      render(
        <ReturModal sale={saleWithDiscount} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />,
      );
      fireEvent.click(screen.getAllByLabelText(/^Tambah/)[0]);
      const label = screen.getByText(/Total retur/);
      const row = label.closest("div")!;
      expect(row).toHaveTextContent("Rp 100000");
      expect(row).not.toHaveTextContent("140000");
    });

    it("menampilkan catatan penjelas diskon saat transaksi asal punya diskon", () => {
      render(
        <ReturModal sale={saleWithDiscount} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />,
      );
      fireEvent.click(screen.getAllByLabelText(/^Tambah/)[0]);
      expect(screen.getByText(/Termasuk potongan diskon/i)).toBeInTheDocument();
    });

    it("TIDAK menampilkan catatan diskon kalau transaksi asal tidak ada diskon", () => {
      render(<ReturModal sale={sale} onClose={vi.fn()} onConfirm={vi.fn()} saving={false} />);
      fireEvent.click(screen.getAllByLabelText(/^Tambah/)[0]);
      expect(screen.queryByText(/Termasuk potongan diskon/i)).not.toBeInTheDocument();
    });
  });

  it("jumlah langsung terisi 1 kalau transaksinya cuma 1 pcs", () => {
    const onConfirm = vi.fn();
    const one = { ...sale, items: [{ ...sale.items[0], qty: 1 }] };
    render(<ReturModal sale={one} onClose={vi.fn()} onConfirm={onConfirm} saving={false} />);
    fireEvent.click(screen.getByText(/Konfirmasi Retur/i));
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({ items: [expect.objectContaining({ qty: 1 })], total: 100000 }),
    ]);
  });

  it("jumlah warna langsung terisi 1 kalau transaksinya cuma 1 pcs", () => {
    const onConfirm = vi.fn();
    const one = {
      ...sale,
      items: [{ ...sale.items[0], qty: null, warna: [{ nama: "HITAM", qty: 1 }] }],
    };
    render(<ReturModal sale={one} onClose={vi.fn()} onConfirm={onConfirm} saving={false} />);
    fireEvent.click(screen.getByText(/Konfirmasi Retur/i));
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({
        items: [expect.objectContaining({ warna: [{ nama: "HITAM", qty: 1 }] })],
        total: 100000,
      }),
    ]);
  });
});
