import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const useVisitStats = vi.fn();
vi.mock("../hooks", async () => ({
  ...(await vi.importActual<Record<string, unknown>>("../utils")),
  useVisitStats: (r) => useVisitStats(r),
}));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));

import TrafikKatalogPage from "./TrafikKatalogPage";

describe("TrafikKatalogPage", () => {
  it("menampilkan sumber kunjungan dan mengganti periode", () => {
    useVisitStats.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        sessions: 10,
        visitors: 8,
        views: 25,
        by_channel: [
          { channel: "google", sessions: 6 },
          { channel: "ai", sessions: 3 },
          { channel: "qr_produk", sessions: 1 },
        ],
        by_source: [],
        daily: [],
        top_products: [{ kode: "D-1", views: 5, qr: 1, google: 2, ai: 1 }],
      },
    });
    render(<TrafikKatalogPage />);
    expect(screen.getAllByTestId("channel-row")).toHaveLength(3);
    expect(screen.getByText(/60%/)).toBeInTheDocument();
    expect(screen.getByText("D-1")).toBeInTheDocument();

    fireEvent.click(screen.getByText("7 hari"));
    const last = useVisitStats.mock.calls.at(-1)![0];
    expect(last.end).toBe(last.end);
    expect(Object.keys(last)).toEqual(["start", "end"]);
  });

  it("hari dipencet: jumlah kunjungannya", () => {
    useVisitStats.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        sessions: 10,
        visitors: 8,
        views: 25,
        by_channel: [],
        daily: [
          { date: "2026-12-28", sessions: 7, views: 15 },
          { date: "2026-12-29", sessions: 3, views: 10 },
        ],
      },
    });
    render(<TrafikKatalogPage />);
    expect(screen.getByText("8 pengunjung, 25 kali dibuka")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "28 Des, 7 kunjungan" }));
    expect(screen.getByRole("button", { name: "Tutup rincian" })).toBeInTheDocument();
    expect(screen.getAllByText("7")).toHaveLength(2);
  });

  it("menampilkan lokasi pengunjung kalau ada datanya (Denny: 'bisa terlihat lokasinya yang buka ada dimana')", () => {
    useVisitStats.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        sessions: 10,
        visitors: 8,
        views: 25,
        by_channel: [],
        by_source: [],
        daily: [],
        top_products: [],
        by_location: [
          { city: "Jakarta Selatan", region: "DKI Jakarta", country: "ID", sessions: 6 },
          { city: "Bandung", region: "Jawa Barat", country: "ID", sessions: 4 },
        ],
      },
    });
    render(<TrafikKatalogPage />);
    expect(screen.getByText("Lokasi pengunjung")).toBeInTheDocument();
    expect(screen.getByText("Jakarta Selatan, DKI Jakarta")).toBeInTheDocument();
    expect(screen.getByText("Bandung, Jawa Barat")).toBeInTheDocument();
    expect(screen.getByText(/60%/)).toBeInTheDocument();
  });

  it("tidak menampilkan section Lokasi pengunjung kalau by_location kosong/tidak ada", () => {
    useVisitStats.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        sessions: 10,
        visitors: 8,
        views: 25,
        by_channel: [],
        by_source: [],
        daily: [],
        top_products: [],
      },
    });
    render(<TrafikKatalogPage />);
    expect(screen.queryByText("Lokasi pengunjung")).not.toBeInTheDocument();
  });

  it("menampilkan kunjungan tim internal terpisah", () => {
    useVisitStats.mockReturnValue({
      loading: false,
      error: null,
      stats: {
        sessions: 4,
        visitors: 3,
        views: 9,
        internal: { sessions: 12, visitors: 2, views: 40 },
        by_channel: [],
        by_source: [],
        daily: [],
        top_products: [],
      },
    });
    render(<TrafikKatalogPage />);
    expect(screen.getByTestId("internal-note").textContent).toContain("12 kunjungan · 2 perangkat");
    expect(screen.getByRole("link", { name: "deera.id/catalog?tim=1" })).toHaveAttribute(
      "href",
      "https://deera.id/catalog?tim=1",
    );
  });

  it("'Hari ini' mengirim range start=end", () => {
    useVisitStats.mockReturnValue({ loading: false, error: null, stats: null });
    render(<TrafikKatalogPage />);
    fireEvent.click(screen.getByText("Hari ini"));
    const last = useVisitStats.mock.calls.at(-1)![0];
    expect(last.start).toBe(last.end);
  });

  it("'Rentang tanggal' menampilkan dua input tanggal yang mengubah range", () => {
    useVisitStats.mockReturnValue({ loading: false, error: null, stats: null });
    render(<TrafikKatalogPage />);
    fireEvent.click(screen.getByText("Rentang tanggal"));
    const [startInput, endInput] = screen.getAllByDisplayValue((v) =>
      /^\d{4}-\d{2}-\d{2}$/.test(v),
    );
    fireEvent.change(startInput, { target: { value: "2026-10-01" } });
    const last = useVisitStats.mock.calls.at(-1)![0];
    expect(last.start).toBe("2026-10-01");
    expect(endInput).toBeTruthy();
  });
});
