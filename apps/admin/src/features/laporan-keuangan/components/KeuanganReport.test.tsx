import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));

import LaporanKeuangan from "./KeuanganReport";

const sales = [
  {
    id: "s1",
    type: "sale",
    date: "2026-07-04",
    total: 100000,
    discount: 0,
    items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 1 }],
  },
  {
    id: "s2",
    type: "retur",
    date: "2026-07-05",
    total: 40000,
    discount: 0,
    items: [{ kode: "D-02", size: "Gamis", harga: 40000, hpp: 30000, qty: 1 }],
  },
];

const item = (harga: number, hpp: number, qty: number) => ({ kode: "D-01", harga, hpp, qty });
const twoWeeks = [
  {
    id: "a",
    type: "sale",
    date: "2026-07-06",
    total: 300000,
    discount: 20000,
    items: [item(160000, 90000, 2)],
  },
  {
    id: "b",
    type: "sale",
    date: "2026-07-08",
    total: 150000,
    discount: 0,
    items: [item(150000, 95000, 1)],
  },
  {
    id: "c",
    type: "retur",
    date: "2026-07-14",
    total: 160000,
    discount: 0,
    items: [item(160000, 90000, 1)],
  },
  {
    id: "d",
    type: "sale",
    date: "2026-07-15",
    total: 80000,
    discount: 5000,
    items: [item(85000, 60000, 1)],
  },
];

const EXPECTED = [
  "Omset",
  "Rp 530000",
  "3 transaksi",
  "Keuntungan",
  "Rp 195000",
  "Margin 37%",
  "Modal (HPP)",
  "Rp 335000",
  "total biaya produk",
  "Total Diskon",
  "Rp 25000",
  "udah kepotong dari untung",
  "↩ Total Retur: Rp 160000 (1 transaksi)",
  "Ringkasan Mingguan",
  "Rata-rata/Minggu",
  "185000",
  "Minggu Terbaik",
  "450000",
  "13 Jul – 19 Jul 2026",
  "2 transaksi",
  "-80000",
  "-50000",
  "6 Jul – 12 Jul 2026",
  "2 transaksi",
  "450000",
  "+175000",
  "Omset per Hari",
  "Rab, 15 Jul",
  "1 transaksi",
  "80000",
  "+20000",
  "Sel, 14 Jul",
  "1 transaksi",
  "-160000",
  "-70000",
  "Rab, 8 Jul",
  "1 transaksi",
  "150000",
  "+55000",
  "Sen, 6 Jul",
  "1 transaksi",
  "300000",
  "+120000",
];

describe("KeuanganReport", () => {
  it("semua angka tetap sama untuk data dua minggu dengan diskon dan retur", () => {
    const { container } = render(<LaporanKeuangan sales={twoWeeks as never} />);
    const shown = [...container.querySelectorAll("p")].map((p) => p.textContent);
    expect(shown).toEqual(EXPECTED);
  });

  it("kalau rugi, ruginya ditulis dan merah", () => {
    render(
      <LaporanKeuangan sales={[{ ...twoWeeks[1], total: 85000, discount: 65000 }] as never} />,
    );
    expect(screen.getByText("Rp -10000")).toHaveClass("text-aurum-danger");
  });

  it("renders Omset section", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getAllByText(/Omset|omset/i)[0]).toBeInTheDocument();
  });

  it("shows total omset from non-retur sales", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getByText("100000")).toBeInTheDocument();
  });

  it("renders with empty sales", () => {
    const { container } = render(<LaporanKeuangan sales={[]} />);
    expect(container).not.toBeEmptyDOMElement();
  });

  it("shows keuntungan section", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getAllByText(/Untung|keuntungan|Keuntungan/i)[0]).toBeInTheDocument();
  });

  describe("Omset per Hari — retur sbg pengurang di tanggal proses", () => {
    it("hari retur (07-05) menampilkan omset NEGATIF, bukan dikeluarkan dari breakdown", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("-40000")).toBeInTheDocument();
    });

    it("hari retur juga menampilkan keuntungan negatif (bukan disembunyikan)", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("-10000")).toBeInTheDocument();
    });

    it("hari transaksi asal (07-04) TIDAK ikut terpotong — retur nempel di tanggalnya sendiri", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("100000")).toBeInTheDocument();
      expect(screen.queryByText("60000")).not.toBeInTheDocument();
    });

    it("kartu Omset keseluruhan tetap dari realSales saja, tidak ikut dikurangi retur", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("Rp 100000")).toBeInTheDocument();
    });
  });
});
