import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LaporanPasarShareSheet from "./LaporanPasarShareSheet";

const data = {
  locLabel: "Cideng",
  dateLabel: "Senin, 28 Desember 2026",
  transaksi: 4,
  omset: 750000,
  pcs: 8,
  totalRetur: 50000,
  returCount: 1,
  topProds: [
    { kode: "D-01-OSK", qty: 6 },
    { kode: "D-02-VCS", qty: 2 },
  ],
};

describe("LaporanPasarShareSheet", () => {
  it("angka hari pasar dan top produk dengan kop gaya surat jalan", () => {
    render(<LaporanPasarShareSheet data={data} />);
    expect(screen.getByText("LAPORAN PASAR")).toBeInTheDocument();
    expect(screen.getByText("Cideng · Senin, 28 Desember 2026")).toBeInTheDocument();
    for (const t of [
      "Rp 750.000",
      "8 pcs",
      "4",
      "Rp 50.000",
      "1 retur",
      "TOP PRODUK TERJUAL",
      "D-01-OSK",
      "6 pcs",
    ]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
  });

  it("tanpa transaksi menampilkan pesan, tanpa retur tampil kosong", () => {
    const { rerender } = render(<LaporanPasarShareSheet data={{ ...data, transaksi: 0 }} />);
    expect(screen.getByText("Belum ada transaksi di Cideng hari ini")).toBeInTheDocument();
    rerender(
      <LaporanPasarShareSheet data={{ ...data, totalRetur: 0, returCount: 0, topProds: [] }} />,
    );
    expect(screen.getAllByText("—").length).toBe(1);
    expect(screen.getByText("tidak ada")).toBeInTheDocument();
    expect(screen.queryByText("TOP PRODUK TERJUAL")).toBeNull();
  });

  it("shows omset as the main figure", () => {
    const { rerender } = render(<LaporanPasarShareSheet data={data} />);
    expect(screen.getByText("Rp 750.000").style.fontSize).toBe("34px");
    rerender(<LaporanPasarShareSheet data={{ ...data, omset: 0 }} />);
    expect(screen.getByText("Rp 0")).toBeInTheDocument();
  });
});
