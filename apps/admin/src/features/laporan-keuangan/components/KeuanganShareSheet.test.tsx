import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import KeuanganShareSheet from "./KeuanganShareSheet";

const summary = {
  omset: 1500000,
  modal: 900000,
  keuntungan: 600000,
  totalDiskon: 20000,
  totalRetur: 100000,
  marginPct: 40,
  transaksi: 12,
  returCount: 1,
};
const days = [
  ["2026-12-05", { omset: 1000000, keuntungan: 400000, count: 8 }],
  ["2026-12-01", { omset: -100000, keuntungan: -40000, count: 1 }],
];
const weeks = [
  { key: "w1", label: "1–7 Des", omset: 900000, keuntungan: 0, count: 9 },
  { key: "w2", label: "8–14 Des", omset: -50000, keuntungan: -10000, count: 3 },
];

describe("KeuanganShareSheet", () => {
  it("menampilkan angka laporan dengan kop gaya surat jalan", () => {
    render(
      <KeuanganShareSheet
        summary={summary}
        days={days as never}
        weeks={weeks}
        rataMingguan={425000}
        bestWeek={weeks[0]}
      />,
    );
    expect(screen.getByText("LAPORAN KEUANGAN")).toBeInTheDocument();
    expect(screen.getByText("1 Desember 2026 – 5 Desember 2026")).toBeInTheDocument();
    for (const t of [
      "Rp 1.500.000",
      "12 transaksi",
      "Rp 600.000",
      "Margin 40%",
      "Rp 900.000",
      "Rp 20.000",
      "Total Retur: Rp 100.000 (1 transaksi)",
      "RINGKASAN MINGGUAN",
      "425.000",
      "1–7 Des",
      "OMSET PER HARI",
      "-100.000",
      "+400.000",
      "-40.000",
    ]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
  });

  it("tanpa mingguan, tanpa retur, angka kosong dan satu hari", () => {
    render(
      <KeuanganShareSheet
        summary={{ ...summary, keuntungan: 0, modal: 0, totalDiskon: 0, totalRetur: 0 }}
        days={[["2026-12-05", { omset: 5000, keuntungan: 0, count: 1 }]]}
        weeks={[weeks[0]]}
        rataMingguan={0}
        bestWeek={null}
      />,
    );
    expect(screen.getByText("5 Desember 2026")).toBeInTheDocument();
    expect(screen.queryByText("RINGKASAN MINGGUAN")).toBeNull();
    expect(screen.queryByText(/Total Retur/)).toBeNull();
    expect(screen.getAllByText("—").length).toBe(3);
  });

  it("minggu terbaik minus dan tanpa tanggal valid", () => {
    render(
      <KeuanganShareSheet
        summary={summary}
        days={[]}
        weeks={weeks}
        rataMingguan={0}
        bestWeek={weeks[1]}
      />,
    );
    expect(screen.getAllByText("-50.000").length).toBeGreaterThan(0);
  });

  it("shows omset as the main figure, red when it is minus", () => {
    render(
      <KeuanganShareSheet
        summary={{ ...summary, omset: -250000 }}
        days={[]}
        weeks={[]}
        rataMingguan={0}
        bestWeek={null}
      />,
    );
    const omset = screen.getByText("Rp -250.000");
    expect(omset.style.fontSize).toBe("34px");
    expect(omset.style.color).toBe("rgb(183, 28, 28)");
  });
});
