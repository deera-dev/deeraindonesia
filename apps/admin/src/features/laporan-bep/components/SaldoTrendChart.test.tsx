import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LedgerPoint } from "../utils";
import SaldoTrendChart from "./SaldoTrendChart";

const day = (tanggal: string, from: number, margin: number, cost: number): LedgerPoint => ({
  tanggal,
  lokasi: cost > 0 ? "cideng" : "gudang",
  isMarketDay: cost > 0,
  hppPasarHariIni: cost,
  saldoSebelumnya: from,
  pcsLakuAktual: margin / 50_000,
  marginTerkumpul: margin,
  saldoBaru: from + margin - cost,
  targetPcsHariIni: 0,
  status: from + margin - cost < 0 ? "DEFISIT" : "TABUNGAN",
});

const LEDGER = [
  day("2026-12-07", 0, 500_000, 1_000_000),
  day("2026-12-08", -500_000, 0, 0),
  day("2026-12-10", -500_000, 3_000_000, 1_000_000),
];

describe("SaldoTrendChart", () => {
  it("bilang udah balik modal, lebihnya, dan sejak kapan", () => {
    render(<SaldoTrendChart ledger={LEDGER} />);
    expect(screen.getByText("Udah balik modal, lebihnya")).toBeInTheDocument();
    expect(screen.getByText("1,5 jt")).toBeInTheDocument();
    expect(screen.getByText(/Sejak Kamis, 10 Des 2026/)).toHaveTextContent("di 1 dari 2 hari");
  });

  it("belum balik modal: kurangnya", () => {
    render(
      <SaldoTrendChart ledger={[...LEDGER.slice(0, 2), day("2026-12-10", -500_000, 0, 1e6)]} />,
    );
    expect(screen.getByText("Belum balik modal, kurangnya")).toBeInTheDocument();
    expect(screen.queryByText(/Sejak/)).toBeNull();
  });

  it("hari dipencet: laku, untung, ongkos, dan saldonya", () => {
    render(<SaldoTrendChart ledger={LEDGER} />);
    fireEvent.click(screen.getByText("Pencet harinya buat lihat rincian"));
    expect(screen.getByText("60 pcs")).toBeInTheDocument();
    expect(screen.getByText("Rp 3.000.000")).toBeInTheDocument();
    expect(screen.getByText("Rp 1.000.000")).toBeInTheDocument();
    expect(screen.getByText("Saldo, udah lebih")).toBeInTheDocument();
  });

  it("kurang dari dua hari pasar belum ada grafiknya", () => {
    const { container } = render(<SaldoTrendChart ledger={LEDGER.slice(0, 2)} />);
    expect(container).toBeEmptyDOMElement();
  });
});
