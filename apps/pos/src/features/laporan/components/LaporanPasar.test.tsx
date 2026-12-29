import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));

vi.mock("@deera/shared/lib/marketDay", () => ({
  getTodayInfo: vi.fn(() => ({ loc: "gudang", label: "Gudang", day: "Rabu" })),
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
  getMarketLabel: (loc) => ({ cideng: "Cideng", tegalgubug: "Tegalgubug" })[loc] ?? loc,
}));

vi.mock("../api", () => ({
  fetchPasarHistorySales: vi.fn().mockResolvedValue([]),
}));

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue("data:image/png;base64,abc"),
}));

vi.mock("../../../shared/lib/salesUtils", () => ({
  effectiveQty: (item) => item.qty ?? 1,
  itemProfit: (item) => (item.harga - (item.hpp ?? 0)) * (item.qty ?? 1),
}));

import { getTodayInfo } from "@deera/shared/lib/marketDay";
import { localDateStr } from "../../../shared/lib/localDate";
import { fetchPasarHistorySales } from "../api";
import LaporanPasar from "./LaporanPasar";

const today = localDateStr();

const todayCidengSales = [
  {
    id: "s1",
    type: "sale",
    location: "cideng",
    total: 150000,
    date: today,
    items: [{ kode: "D-01", harga: 100000, hpp: 70000, qty: 2, warna: null }],
  },
  {
    id: "s2",
    type: "retur",
    location: "cideng",
    total: 50000,
    date: today,
    items: [{ kode: "D-01", harga: 50000, hpp: 0, qty: 1, warna: null }],
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getTodayInfo).mockReturnValue({ loc: "gudang", label: "Gudang", day: "Rabu" });
  vi.mocked(fetchPasarHistorySales).mockResolvedValue([]);
});

const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
const oldSale = {
  id: "h1",
  date: yesterday,
  location: "cideng",
  type: "sale",
  total: 100000,
  created_at: yesterday + "T10:00:00Z",
  items: [{ kode: "D-01", harga: 100000, hpp: 70000, qty: 2, warna: null }],
  discount: 0,
};

describe("LaporanPasar", () => {
  it("says it is not a market day, without share buttons", async () => {
    render(<LaporanPasar sales={[]} />);
    expect(screen.getByText("Hari ini bukan hari pasar")).toBeInTheDocument();
    expect(screen.queryByText("Bagikan")).not.toBeInTheDocument();
    expect(await screen.findByText("Belum ada hari pasar sebelumnya.")).toBeInTheDocument();
  });

  it("shows earlier market days right away on a non-market day", async () => {
    vi.mocked(fetchPasarHistorySales).mockResolvedValue([oldSale]);
    render(<LaporanPasar sales={[]} />);
    expect(await screen.findByRole("button", { name: /Cideng/ })).toHaveTextContent("Rp 100000");
  });

  it("renders market day header when loc is cideng", () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    render(<LaporanPasar sales={[]} />);
    expect(screen.getByText("Pasar Cideng")).toBeInTheDocument();
  });

  it("shows 'Belum ada transaksi' when no today sales at location", () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    render(<LaporanPasar sales={[]} />);
    expect(screen.getByText(/Belum ada transaksi di/)).toBeInTheDocument();
  });

  it("shows stat cards when today sales exist", () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    render(<LaporanPasar sales={todayCidengSales as never} />);
    expect(screen.getByText("Omset").parentElement).toHaveTextContent("Rp 150000");
    expect(screen.getByText("Barang").parentElement).toHaveTextContent("2 pcs");
    expect(screen.queryByText("Keuntungan")).not.toBeInTheDocument();
    expect(screen.getByText("1 transaksi")).toBeInTheDocument();
    expect(screen.getByText("1 retur, Rp 50000")).toBeInTheDocument();
  });

  it("shows top produk section when sales have items", () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    render(<LaporanPasar sales={todayCidengSales as never} />);
    expect(screen.getByText("Paling laku")).toBeInTheDocument();
    expect(screen.getByText("D-01")).toBeInTheDocument();
  });

  it("shows Simpan PNG and Bagikan buttons", () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    render(<LaporanPasar sales={todayCidengSales as never} />);
    expect(screen.getByText("Simpan PNG")).toBeInTheDocument();
    expect(screen.getByText("Bagikan")).toBeInTheDocument();
  });

  it("calls toPng when Simpan PNG clicked", async () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    const { toPng } = await import("html-to-image");
    render(<LaporanPasar sales={todayCidengSales as never} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Simpan PNG"));
    });
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    expect(vi.mocked(toPng).mock.calls[0][0]).toHaveTextContent("LAPORAN PASAR");
    expect(vi.mocked(toPng).mock.calls[0][0]).toHaveTextContent("Cideng");
    await waitFor(() => expect(screen.queryByText("LAPORAN PASAR")).toBeNull());
  });

  it("falls back to WA when navigator.share is unavailable", async () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    Object.assign(navigator, { share: undefined, canShare: undefined });
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<LaporanPasar sales={todayCidengSales as never} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Bagikan"));
    });
    await waitFor(() =>
      expect(openSpy).toHaveBeenCalledWith(expect.stringContaining("wa.me"), "_blank"),
    );
    openSpy.mockRestore();
  });

  it("calls navigator.share with text when available but canShare is unavailable", async () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    const shareSpy = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share: shareSpy, canShare: undefined });
    render(<LaporanPasar sales={todayCidengSales as never} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Bagikan"));
    });
    await waitFor(() => expect(shareSpy).toHaveBeenCalled());
    Object.assign(navigator, { share: undefined });
  });

  it("lists earlier market days under today, never today itself", async () => {
    vi.mocked(getTodayInfo).mockReturnValue({ loc: "cideng", label: "Cideng", day: "Senin" });
    vi.mocked(fetchPasarHistorySales).mockResolvedValue([
      oldSale,
      { ...oldSale, id: "h2", date: localDateStr() },
    ]);
    render(<LaporanPasar sales={todayCidengSales as never} />);
    expect(await screen.findAllByRole("button", { name: /Cideng/ })).toHaveLength(1);
  });

  it("shows loading state while earlier days are being fetched", () => {
    vi.mocked(fetchPasarHistorySales).mockReturnValue(new Promise(() => {}));
    render(<LaporanPasar sales={[]} />);
    expect(screen.getByText("Memuat hari pasar...")).toBeInTheDocument();
  });

  it("says so when earlier days can't be loaded", async () => {
    vi.mocked(fetchPasarHistorySales).mockResolvedValue(null);
    render(<LaporanPasar sales={[]} />);
    expect(await screen.findByText(/belum bisa dimuat/)).toBeInTheDocument();
  });

  it("opens and closes an earlier day", async () => {
    vi.mocked(fetchPasarHistorySales).mockResolvedValue([oldSale]);
    render(<LaporanPasar sales={[]} />);
    const row = await screen.findByRole("button", { name: /Cideng/ });
    expect(screen.queryByText("Omset")).not.toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.getByText("Omset").parentElement).toHaveTextContent("Rp 100000");
    expect(screen.getByText("Barang").parentElement).toHaveTextContent("2 pcs");
    fireEvent.click(row);
    expect(screen.queryByText("Omset")).not.toBeInTheDocument();
  });

  it("renders with empty sales (smoke test)", () => {
    const { container } = render(<LaporanPasar sales={[]} />);
    expect(container).not.toBeEmptyDOMElement();
  });
});
