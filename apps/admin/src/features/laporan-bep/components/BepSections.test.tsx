import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import type { BepFigures } from "../hooks";

vi.mock("./SaldoTrendChart", () => ({ default: () => <p>Grafik saldo</p> }));

const { default: BepSections } = await import("./BepSections");

const target = {
  targetProduksiPcs: 40,
  modalBahanDibutuhkan: 4000000,
  hppPasarPeriode: 660000,
  pcsOngkosPasar: 10,
  pcsKejarUtang: 0,
};
const location = {
  hppPasar: { perHari: 200000 },
  pcsPerHari: 4,
  pcsPerMinggu: 8,
  pcsPerBulan: 32,
  pcsPerTahun: 400,
};
const figures = {
  isMarketDay: false,
  todayLoc: "gudang",
  todayLedger: null,
  targetMingguIni: target,
  targetProduksi: target,
  saldoAkhir: 500000,
  saldoBersih: 300000,
  totalUtangBahan: 200000,
  hppRataRata: 100000,
  proyeksiUtang: { skedul: [], bulanKekurangan: null },
  ledger: [{}, {}],
  bepByLokasi: { cideng: location, tegalgubug: location },
  kebutuhanBahan: { modalBahanMingguan: 7000000, pcsPerMinggu: 70, effectiveWindowDays: 60 },
  marginPerPcs: 50000,
  hargaJualRataRata: 150000,
} as unknown as BepFigures;

afterEach(() => vi.unstubAllGlobals());

describe("BepSections on a wide screen", () => {
  it.each([1440, 1920])("at %i shows every section open, each once", (width) => {
    stubScreenWidth(width);
    render(<BepSections figures={figures} startDate="2026-12-21" />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(8);
    expect(screen.getByText("Grafik saldo")).toBeInTheDocument();
    expect(screen.getByTestId("bep-cideng")).toBeInTheDocument();
    expect(screen.getByText("Terjual per minggu")).toBeInTheDocument();
    expect(screen.getByText(/Tidak ada utang bahan yang belum lunas/)).toBeInTheDocument();
  });
});
