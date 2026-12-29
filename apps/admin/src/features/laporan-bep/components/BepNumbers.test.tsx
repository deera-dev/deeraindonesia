import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("./SaldoTrendChart", () => ({ default: () => null }));

const jual = (date: string, qty: number, type = "sale") => ({
  date,
  type,
  location: date === "2026-12-25" ? "tegalgubug" : "cideng",
  items: [{ kode: "D-01-OSK", harga: 150000, hpp: 100000, qty }],
});
const sources = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("../api", () => ({
  fetchBepSources: async () => sources.value,
  saveBiayaPasar: vi.fn(),
}));

import BepPage from "./BepPage";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 28, 14, 0) });
  sources.value = {
    biayaRows: [
      { lokasi: "cideng", transport_per_trip: 200000, sewa_lapak_per_tahun: 52000000 },
      { lokasi: "tegalgubug", transport_per_trip: 1000000, sewa_lapak_per_tahun: 26000000 },
    ],
    salesRows: [
      jual("2026-12-21", 30),
      jual("2026-12-24", 12),
      jual("2026-12-24", 2, "retur"),
      jual("2026-12-25", 41),
      jual("2026-12-28", 9),
    ],
    hppTotals: [100000, 0, 110000],
    utangRows: [
      { total_harga: 4000000, jatuh_tempo: "2027-01-10" },
      { total_harga: 900000, jatuh_tempo: "2027-02-10" },
    ],
  };
});
afterEach(() => vi.useRealTimers());

async function openPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <BepPage />
    </QueryClientProvider>,
  );
  await act(async () => {});
  await screen.findAllByText(/hari ini/i);
  return view;
}

const openFolds = () => {
  for (const b of screen.queryAllByRole("button", { expanded: false }))
    if (b.getAttribute("aria-haspopup") !== "menu") fireEvent.click(b);
};

const statValue = (scope: HTMLElement, label: string) =>
  within(scope).getByText(label).nextElementSibling?.textContent;

const fold = (name: RegExp) =>
  screen.getByRole("button", { name }).closest("section") as HTMLElement;

describe("angka BEP sama dengan sebelum tata letak baru", () => {
  it("urutan: Hari ini, Minggu ini, Saldo, sisanya terlipat", async () => {
    await openPage();
    const heads = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(heads.slice(0, 3)).toEqual(["Hari ini di Cideng", "Minggu ini", "Saldo"]);
    expect(screen.queryByText(/Ongkos pasar/)).not.toBeInTheDocument();
    expect(screen.queryByText("Januari 2027")).not.toBeInTheDocument();
    expect(fold(/^Minggu depan/)).toHaveTextContent("120,9 pcs");
    expect(fold(/^Proyeksi utang bahan/)).toHaveTextContent("Belum cukup");
    expect(fold(/^Modal bahan rutin/)).toHaveTextContent("Rp 1.102.500 per minggu");
  });

  it("semua angka utama", async () => {
    const { container } = await openPage();
    const today = screen.getByRole("region", { name: "Hari ini" });
    expect(statValue(today, "Sudah laku")).toBe("9 pcs");
    expect(statValue(today, "Target")).toBe("0 pcs");
    openFolds();
    openFolds();

    for (const section of [
      screen.getByText("Minggu ini").closest("section") as HTMLElement,
      fold(/^Minggu depan/),
    ]) {
      expect(statValue(section, "Perlu terjual")).toBe("120,9 pcs");
      expect(statValue(section, "Modal produksi baru")).toBe("Rp 12.692.885");
      expect(section).toHaveTextContent("diperkirakan Rp 2.900.000.");
      expect(section).toHaveTextContent("dari ongkos pasar saja perlu 40 pcs");
      expect(section).toHaveTextContent("Ditambah 80,9 pcs porsi cicilan");
    }

    expect(statValue(container, "Untung pasar")).toBe("Rp 900.000");
    expect(statValue(container, "Setelah utang bahan")).toBe("-Rp 4.000.000");
    expect(container).toHaveTextContent("totalnya Rp 4.900.000");
    expect(container).toHaveTextContent("Senin, 21 Des 2026");

    const cells = (loc: string) =>
      [...screen.getByTestId(`bep-${loc}`).querySelectorAll("p")].map((p) => p.textContent);
    expect(cells("cideng")).toEqual([
      "Ongkos Rp 700.000 per hari",
      ...["Hari", "14", "Minggu", "28", "Bulan", "121,3", "Tahun", "1.456"],
    ]);
    expect(cells("tegalgubug")).toEqual([
      "Ongkos Rp 1.500.000 per hari",
      ...["Hari", "30", "Minggu", "30", "Bulan", "130", "Tahun", "1.560"],
    ]);

    const rutin = fold(/^Modal bahan rutin/);
    expect(statValue(rutin, "Terjual per minggu")).toBe("10,5 pcs");
    expect(statValue(rutin, "Modal bahan")).toBe("Rp 1.102.500");

    const utang = fold(/^Proyeksi utang bahan/);
    expect(statValue(utang, "Utang belum lunas")).toBe("Rp 4.900.000");
    expect(statValue(utang, "Saldo bersih per minggu")).toBe("-Rp 2.375.000");
    expect(utang).toHaveTextContent("Kurang Rp 7.510.714");
    expect(utang).toHaveTextContent("Kurang Rp 18.928.571");
    expect(container).toHaveTextContent("terakhir Rp 50.000, harga jual rata-rata Rp 150.000.");
  });

  it("belum balik modal: menyebut sisa pcs yang harus laku", async () => {
    sources.value = {
      ...sources.value,
      salesRows: [{ ...jual("2026-12-28", 9), location: "cideng" }],
    };
    await openPage();
    expect(screen.getByText("Kurang 5 pcs lagi supaya balik modal hari ini.")).toBeInTheDocument();
    expect(screen.getByTestId("bep-progress").style.width).toMatch(/^64\.28/);
  });

  it("bukan hari pasar: dikatakan apa adanya", async () => {
    vi.setSystemTime(new Date(2026, 11, 29, 10, 0));
    await openPage();
    expect(screen.getByText(/bukan hari pasar/)).toBeInTheDocument();
    expect(screen.queryByText("Sudah laku")).not.toBeInTheDocument();
  });
});
