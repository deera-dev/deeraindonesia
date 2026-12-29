import { render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  getTodayInfo: vi.fn(() => ({ location: "gudang", label: "Gudang", isMarketDay: false })),
  getMarketLabel: vi.fn(() => "Gudang"),
  getMarketLocation: vi.fn(() => "gudang"),
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({
  findEarliestMarketDate: vi.fn(() => "2024-01-01"),
  localDateStr: vi.fn(() => "2024-01-01"),
  getSisaHariMingguIni: vi.fn(() => 3),
  computeMarginPerPcs: vi.fn(() => ({ marginPerPcs: 20000, hargaJualRataRata: 100000 })),
  computeBepLokasi: vi.fn(() => ({
    hppPasar: { perHari: 0, perMinggu: 0, perBulan: 0, perTahun: 0 },
    pcsPerHari: 0,
    pcsPerMinggu: 0,
    pcsPerBulan: 0,
    pcsPerTahun: 0,
  })),
  computeSaldoHarian: vi.fn(() => ({ ledger: [], saldoAkhir: 500000 })),
  computeTargetProduksi: vi.fn(() => ({
    targetProduksiPcs: 10,
    modalBahanDibutuhkan: 0,
    hppPasarPeriode: 0,
    pcsOngkosPasar: 0,
    pcsKejarUtang: 0,
  })),
  computeKebutuhanBahanMingguan: vi.fn(() => ({
    pcsPerMinggu: 5,
    modalBahanMingguan: 0,
    effectiveWindowDays: 30,
  })),
  computeProyeksiUtangVsSaldo: vi.fn(() => ({ bulanKekurangan: null, skedul: [] })),
  DEFAULT_BIAYA_PASAR: {
    cideng: { transport_per_trip: 180000, sewa_lapak_per_tahun: 50000000 },
    tegalgubug: { transport_per_trip: 1250000, sewa_lapak_per_tahun: 27000000 },
  },
}));

const api = vi.hoisted(() => ({ fetchBepSources: vi.fn(), saveBiayaPasar: vi.fn() }));
vi.mock("../api", () => api);

vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("./ProyeksiUtangBahan", () => ({
  default: () => <div data-testid="proyeksi-utang" />,
}));

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import BepPage from "./BepPage";

function renderBep() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BepPage />
    </QueryClientProvider>,
  );
}

describe("BepReport", () => {
  it("shows loading spinner initially", () => {
    renderBep();
    expect(screen.getByText(/Memuat data BEP/i)).toBeInTheDocument();
  });

  it("renders BEP content after loading completes", async () => {
    renderBep();
    await waitFor(() => expect(screen.queryByText("Memuat data BEP...")).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    const matches = screen.getAllByText(/BEP|Break Even|Pasar/i);
    expect(matches.length).toBeGreaterThan(0);
  });

  it("Proyeksi utang bahan terlipat, tampil setelah dibuka", async () => {
    renderBep();
    await waitFor(() => expect(screen.queryByText("Memuat data BEP...")).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    expect(screen.queryByTestId("proyeksi-utang")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Proyeksi utang bahan/ }));
    expect(screen.getByTestId("proyeksi-utang")).toBeInTheDocument();
  });
});

import {
  computeSaldoHarian,
  computeTargetProduksi,
  findEarliestMarketDate,
} from "@deera/shared/lib/bepUtils";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import userEvent from "@testing-library/user-event";
import { beforeEach } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { toast } from "@deera/shared/features/toast/hooks";

const EMPTY = { biayaRows: [], salesRows: [], hppTotals: [], utangRows: [] };
beforeEach(() => {
  vi.clearAllMocks();
  api.fetchBepSources.mockResolvedValue(EMPTY);
});

async function waitLoaded() {
  await waitFor(() => expect(screen.queryByText("Memuat data BEP...")).not.toBeInTheDocument(), {
    timeout: 4000,
  });
}

async function openBiaya(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Menu lainnya" }));
  await user.click(screen.getByRole("menuitem", { name: "Atur Biaya Pasar" }));
}

describe("BepReport — no market transactions", () => {
  it("shows Belum ada transaksi when findEarliestMarketDate returns null", async () => {
    vi.mocked(findEarliestMarketDate).mockReturnValueOnce(null).mockReturnValueOnce(null);
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 0 });
    renderBep();
    await waitLoaded();
    expect(screen.getByText(/Belum ada transaksi pasar/i)).toBeInTheDocument();
  });
});

describe("BepReport — load error", () => {
  it("shows error banner when the data fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.fetchBepSources.mockRejectedValue(new Error("DB unavailable"));
    renderBep();
    await waitLoaded();
    expect(screen.getByText(/Gagal memuat data BEP/i)).toBeInTheDocument();
    expect(screen.getByText(/hubungi admin/)).toBeInTheDocument();
  });
});

describe("BepReport — negative saldo", () => {
  it("shows negative saldo message when saldoAkhir < 0", async () => {
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: -200000 });
    renderBep();
    await waitLoaded();
    expect(screen.getByText(/belum cukup menutup ongkos pasar/i)).toBeInTheDocument();
  });

  it("shows positive saldo message when saldoAkhir >= 0", async () => {
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    expect(screen.getByText(/sudah lebih besar dari ongkos pasar/i)).toBeInTheDocument();
  });
});

describe("BepReport — BiayaPasarModal", () => {
  it("opens BiayaPasarModal when Atur Biaya Pasar clicked", async () => {
    const user = userEvent.setup();
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    await openBiaya(user);
    expect(screen.getByRole("dialog", { name: "Atur Biaya Pasar" })).toBeInTheDocument();
    expect(screen.getAllByText(/Transport per trip/i).length).toBeGreaterThan(0);
  });

  it("closes BiayaPasarModal on Batal click", async () => {
    const user = userEvent.setup();
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    await openBiaya(user);
    const batals = screen.getAllByText("Batal");
    await user.click(batals.at(-1) as never);
    expect(screen.queryByText(/Transport per trip/i)).not.toBeInTheDocument();
  });

  it("closes BiayaPasarModal on Tutup button click", async () => {
    const user = userEvent.setup();
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    await openBiaya(user);
    await user.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByText(/Transport per trip/i)).not.toBeInTheDocument();
  });

  it("allows typing in transport_per_trip input", async () => {
    const user = userEvent.setup();
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    await openBiaya(user);
    const transInputs = screen.getAllByPlaceholderText(/180\.000|1\.250\.000/);
    await user.clear(transInputs[0]);
    await user.type(transInputs[0], "200000");
    expect((transInputs[0] as HTMLInputElement).value).toBe("200.000");
  });

  it("shows toast.error when BiayaPasarModal save fails ", async () => {
    const user = userEvent.setup();
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    renderBep();
    await waitLoaded();
    await openBiaya(user);
    api.saveBiayaPasar.mockRejectedValue(new Error("offline"));
    await user.click(screen.getByText("Simpan"));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });
});

describe("BepReport — SaldoTrendChart", () => {
  it("renders trend chart section when ledger has >= 2 entries", async () => {
    const mockLedger = Array.from({ length: 3 }, (_, i) => ({
      tanggal: `2024-01-0${i + 1}`,
      lokasi: "cideng",
      isMarketDay: true,
      pcsLakuAktual: 5,
      marginTerkumpul: 100000,
      hppPasarHariIni: 80000,
      targetPcsHariIni: 5,
      saldoBaru: i * 20000,
      status: "SURPLUS",
      dailyNet: 20000,
    }));
    vi.mocked(computeSaldoHarian).mockReturnValue({
      ledger: mockLedger,
      saldoAkhir: 60000,
    } as never);
    renderBep();
    await waitLoaded();
    expect(screen.getByText(/Tren BEP/i)).toBeInTheDocument();
  });
});

describe("BepReport — market day status card", () => {
  it("shows today status card when it is a market day with ledger entry", async () => {
    const today = "2024-01-01";
    const mockLedger = [
      {
        tanggal: today,
        lokasi: "cideng",
        isMarketDay: true,
        pcsLakuAktual: 3,
        marginTerkumpul: 60000,
        hppPasarHariIni: 50000,
        targetPcsHariIni: 5,
        saldoBaru: 10000,
        status: "SURPLUS",
      },
    ];
    vi.mocked(computeSaldoHarian).mockReturnValue({
      ledger: mockLedger,
      saldoAkhir: 10000,
    } as never);
    vi.mocked(getMarketLocation).mockReturnValue("cideng");
    renderBep();
    await waitLoaded();
    expect(screen.getByRole("heading", { name: "Hari ini di Cideng" })).toBeInTheDocument();
    expect(screen.getByText("3 pcs")).toBeInTheDocument();
    expect(screen.getByText("5 pcs")).toBeInTheDocument();
    expect(screen.getByText("Kurang 2 pcs lagi supaya balik modal hari ini.")).toBeInTheDocument();
  });
});

describe("BepReport — kejar utang text", () => {
  it("shows kejar utang text when pcsKejarUtang > 0", async () => {
    vi.mocked(computeSaldoHarian).mockReturnValue({ ledger: [], saldoAkhir: 500000 });
    vi.mocked(computeTargetProduksi).mockReturnValue({
      targetProduksiPcs: 10,
      modalBahanDibutuhkan: 0,
      hppPasarPeriode: 0,
      pcsOngkosPasar: 5,
      pcsKejarUtang: 3,
    } as never);
    renderBep();
    await waitLoaded();
    await userEvent.click(screen.getAllByRole("button", { name: "Dari mana angkanya?" })[0]);
    expect(screen.getAllByText(/porsi cicilan/i).length).toBeGreaterThan(0);
  });
});
