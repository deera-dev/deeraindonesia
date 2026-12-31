import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", () => ({
  useAnalyticsFilter: vi.fn(),
  useAnalyticsInventory: vi.fn(),
  useStockReport: vi.fn(),
}));

import { useAnalyticsFilter, useAnalyticsInventory, useStockReport } from "../../hooks";
import InventoryTab from "./InventoryTab";

const INVENTORY = {
  summary: {
    totalInventoryValue: 50000000,
    totalSkuWithStock: 42,
    avgDailyCogs: 500000,
    daysOfInventory: 100,
    inventoryTurnover: 0.3,
    method: "days_of_inventory_from_current_stock_and_period_cogs",
  },
  loading: false,
  error: null,
  refetch: vi.fn(),
};
const STOCK = {
  states: { gone: 9, untried: 1, nearlyGone: 5, new: 4, idle: 3, slow: 2, moving: 30 },
  lists: {
    longAgo: [{ kode: "D-01-OSK", value: "45 hari, sisa 20" }],
    neverSold: [{ kode: "D-05-XYZ", value: "sisa 11" }],
    slow: [{ kode: "D-03-MKN", value: "laku 4, sisa 80" }],
    nearlyGone: [{ kode: "D-04-CTN", value: "laku 60, sisa 3" }],
    toMarket: [{ kode: "D-08-ABC", value: "30 pcs ke Cideng" }],
    toRemake: [{ kode: "D-10-ABC", value: "laku 120, habis" }],
    atLoss: [{ kode: "D-09-XYZ", value: "jual Rp 90.000, modal Rp 95.000" }],
  },
  loading: false,
  error: null,
  refetch: vi.fn(),
};
const FILTER = { fromDate: "2026-12-01", toDate: "2026-12-30", location: "cideng", kode: null };
const onOpen = vi.fn();
const renderTab = (focus?: string) => render(<InventoryTab focus={focus} onOpen={onOpen} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsFilter).mockReturnValue({ filter: FILTER } as never);
  vi.mocked(useAnalyticsInventory).mockReturnValue(INVENTORY as never);
  vi.mocked(useStockReport).mockReturnValue(STOCK as never);
});

describe("InventoryTab", () => {
  it("shows skeleton loading state sampai angka dan daftar barangnya siap", () => {
    vi.mocked(useStockReport).mockReturnValue({ ...STOCK, loading: true } as never);
    const { container } = renderTab();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("gagal di salah satu sumber: bisa diulang dua-duanya", () => {
    vi.mocked(useStockReport).mockReturnValue({ ...STOCK, error: new Error("gagal") } as never);
    renderTab();
    expect(screen.getByText("Gagal memuat Persediaan.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(INVENTORY.refetch).toHaveBeenCalledTimes(1);
    expect(STOCK.refetch).toHaveBeenCalledTimes(1);
  });

  it("daftarnya ikut saringan pasar dan produk", () => {
    renderTab();
    expect(useStockReport).toHaveBeenCalledWith(FILTER);
  });

  it("renders 4 Ringkasan Persediaan KPI cards", () => {
    renderTab();
    for (const label of [
      "Nilai Persediaan",
      "Jenis Produk Berstok",
      "Kecukupan Stok",
      "Perputaran Stok",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("Kesehatan Stok: tiap kode ada di satu kelompok, dengan jumlahnya", () => {
    renderTab();
    const count = (label: string) =>
      screen.getByText(label, { selector: "p" }).parentElement?.nextElementSibling?.textContent;
    expect(count("Lancar")).toBe("30 kode");
    expect(count("Barang Baru")).toBe("4 kode");
    expect(count("Hampir Habis")).toBe("5 kode");
    expect(count("Lakunya Pelan")).toBe("2 kode");
    expect(count("Lama Nggak Laku")).toBe("3 kode");
    expect(count("Belum ke Pasar")).toBe("1 kode");
  });

  it("yang ditawarin: bawa ke pasar dan bikin lagi modelnya, bukan nambah stok", () => {
    const { container } = renderTab();
    expect(screen.getByText("30 pcs ke Cideng")).toBeInTheDocument();
    expect(screen.getByText("laku 120, habis")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/restock|tambah stok|diisi ulang/i);
  });

  it("kode yang nggak laku atau kejual rugi bisa ditap buat buka produknya", () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /D-09-XYZ/ }));
    expect(onOpen).toHaveBeenLastCalledWith({ page: "/stok/produk", open: "D-09-XYZ" });
    fireEvent.click(screen.getByRole("button", { name: /D-01-OSK/ }));
    expect(onOpen).toHaveBeenLastCalledWith({ page: "/stok/produk", open: "D-01-OSK" });
  });

  it("tiga daftar terlipat di HP, fokus membuka yang dituju saja", () => {
    const { container, unmount } = renderTab();
    const folds = [...container.querySelectorAll("details")];
    expect(folds).toHaveLength(3);
    expect(folds.some((d) => d.open)).toBe(false);
    unmount();
    const { container: focused } = renderTab("kejual-rugi");
    const open = [...focused.querySelectorAll("details[open]")];
    expect(open).toHaveLength(1);
    expect(open[0]).toHaveTextContent("Kejual di Bawah Modal");
  });

  it("no ellipsis/truncate/overflow-hidden anywhere in rendered output", () => {
    const { container } = renderTab();
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });
});
