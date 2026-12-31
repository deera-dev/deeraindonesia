import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", async () => ({
  ...(await import("../../../../../../../test/helpers/analyticsHooks")).reportHooks,
  useAnalyticsMarkets: vi.fn(),
}));

vi.mock("./MarketDetailPanel", () => ({
  default: ({ market }) => <div data-testid="market-detail-panel">Detail: {market}</div>,
}));

import {
  useAnalyticsMarkets,
  useBepHarianPasar,
  useMarketsBefore,
  usePiecesWithoutCost,
} from "../../hooks";
import MarketsTab from "./MarketsTab";

const MARKETS = [
  { location: "cideng", revenue: 3000000, profit: 700000, qty: 15, customer: 5 },
  { location: "gudang", revenue: 2000000, profit: 500000, qty: 10, customer: 3 },
  { location: "tegalgubug", revenue: 0, profit: 0, qty: 0, customer: 0 },
];

const box = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsMarkets).mockReturnValue({ markets: MARKETS, loading: false } as never);
  vi.mocked(useBepHarianPasar).mockReturnValue({});
  vi.mocked(usePiecesWithoutCost).mockReturnValue(() => 0);
});

describe("MarketsTab", () => {
  it("menampilkan BEP harian pasar sebagai angka, dengan catatan biaya bawaan", () => {
    vi.mocked(useBepHarianPasar).mockReturnValue({
      cideng: {
        biayaPerHari: 660000,
        omsetBep: 2300000,
        hariJualan: 9,
        hariRugi: 1,
        labaBersih: 30000000,
        pakaiBawaan: true,
        harian: [
          { tanggal: "2024-01-01", omset: 9000000, laba: 2660000, bersih: 2000000 },
          { tanggal: "2024-01-04", omset: 1000000, laba: 160000, bersih: -500000 },
        ],
      },
    });
    render(<MarketsTab />);
    expect(screen.getByText("30 jt")).toBeInTheDocument();
    expect(screen.getByText(/Harus laku 2,3 jt sehari/)).toHaveTextContent("1 dari 9 hari rugi");
    expect(screen.getByText(/masih pakai angka bawaan/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kamis, 4 Jan, kurang 500 rb" }));
    expect(screen.getByText("Rp 1.000.000")).toBeInTheDocument();
    expect(screen.getByText("Masih kurang")).toBeInTheDocument();
  });

  it("tanpa data BEP tidak menampilkan angka BEP", () => {
    render(<MarketsTab />);
    expect(screen.queryByText(/Balik Modal/)).toBeNull();
    expect(screen.queryByText(/angka bawaan/)).toBeNull();
  });

  it("shows skeleton loading state (Phase 5)", () => {
    vi.mocked(useAnalyticsMarkets).mockReturnValue({ markets: [], loading: true } as never);
    const { container } = render(<MarketsTab />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState with retry when error present (Phase 5)", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsMarkets).mockReturnValue({
      markets: [],
      loading: false,
      error: new Error("gagal"),
      refetch,
    });
    render(<MarketsTab />);
    expect(screen.getByText("Gagal memuat Pasar.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("kotak pasar bilang lagi kebuka atau nggak", () => {
    render(<MarketsTab />);
    expect(box(/Cideng/)).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(box(/Cideng/));
    expect(box(/Cideng/)).toHaveAttribute("aria-expanded", "true");
  });

  it("kotaknya nunjukin laku, porsi, untung, dan pcs; yang kosong ditulis di bawah", () => {
    render(<MarketsTab />);
    expect(box(/Cideng/)).toHaveTextContent("60%3 jtuntung 700 rb, 15 pcs");
    expect(box(/Gudang/)).toHaveTextContent("40%2 jtuntung 500 rb, 10 pcs");
    expect(screen.getByText("Tegalgubug nggak ada penjualan.")).toBeInTheDocument();
  });

  it("naik turun dibanding hari sebanyak itu sebelumnya", () => {
    vi.mocked(useMarketsBefore).mockReturnValue({
      cideng: { location: "cideng", revenue: 2_000_000 },
    });
    render(<MarketsTab />);
    expect(box(/Cideng/)).toHaveTextContent("naik 50%");
    expect(box(/Gudang/)).not.toHaveTextContent(/naik|turun/);
  });

  it("HPP kosong: untungnya dibilang belum ketahuan, bukan sebesar penjualannya", () => {
    vi.mocked(usePiecesWithoutCost).mockReturnValue(
      (_: unknown, location?: string | null) => ({ cideng: 15, gudang: 4 })[location ?? ""] ?? 0,
    );
    render(<MarketsTab />);
    expect(box(/Cideng/)).toHaveTextContent("untungnya belum ketahuan");
    expect(box(/Cideng/)).not.toHaveTextContent("700 rb");
    expect(box(/Gudang/)).toHaveTextContent("untung 500 rb, 10 pcs4 pcs belum ada HPP-nya");
  });

  it("shows a note that the Market filter does not apply to this page", () => {
    render(<MarketsTab />);
    expect(screen.getByText(/filter Pasar di atas nggak dipakai/)).toBeInTheDocument();
  });

  it("shows empty message when markets is empty", () => {
    vi.mocked(useAnalyticsMarkets).mockReturnValue({ markets: [], loading: false } as never);
    render(<MarketsTab />);
    expect(screen.getByText(/Belum ada yang laku/)).toBeInTheDocument();
  });

  describe("lazy loading detail (§PERFORMANCE)", () => {
    it("MarketDetailPanel TIDAK ter-mount untuk market manapun sebelum kotaknya dipencet", () => {
      render(<MarketsTab />);
      expect(screen.queryByTestId("market-detail-panel")).not.toBeInTheDocument();
    });

    it("MarketDetailPanel ter-mount HANYA untuk market yang di-klik", () => {
      render(<MarketsTab />);
      fireEvent.click(box(/Cideng/));

      const panels = screen.getAllByTestId("market-detail-panel");
      expect(panels).toHaveLength(1);
      expect(panels[0]).toHaveTextContent("Detail: cideng");
    });

    it("dipencet lagi meng-unmount MarketDetailPanel (collapse)", () => {
      render(<MarketsTab />);
      fireEvent.click(box(/Cideng/));
      expect(screen.getByTestId("market-detail-panel")).toBeInTheDocument();

      fireEvent.click(box(/Cideng/));
      expect(screen.queryByTestId("market-detail-panel")).not.toBeInTheDocument();
    });

    it("hanya SATU market yang expanded dalam satu waktu (klik market lain menutup yang sebelumnya)", () => {
      render(<MarketsTab />);
      fireEvent.click(box(/Cideng/));
      expect(screen.getAllByTestId("market-detail-panel")).toHaveLength(1);

      fireEvent.click(box(/Gudang/));
      expect(screen.getAllByTestId("market-detail-panel")).toHaveLength(1);
    });
  });

  it("no ellipsis/truncate/overflow-hidden anywhere on the page", () => {
    const { container } = render(<MarketsTab />);
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });
});
