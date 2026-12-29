import { fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({
  useRiwayat: vi.fn(() => ({
    items: [],
    loading: false,
    error: null,
    reload: vi.fn(),
  })),
}));
vi.mock("../components/RiwayatCard", () => ({
  default: ({ item }) => <div data-testid="riwayat-card">{item.kode || item.buyer_name}</div>,
}));
vi.mock("../utils", () => ({
  DATE_PRESETS: [
    { value: "today", label: "Hari Ini" },
    { value: "week", label: "7 Hari" },
    { value: "month", label: "30 Hari" },
    { value: "all", label: "Semua" },
  ],
  CATEGORY_FILTERS: [
    { value: "semua", label: "Semua" },
    { value: "transaksi", label: "Transaksi" },
    { value: "produk", label: "Produk" },
  ],
  groupByDate: vi.fn((items) =>
    items.length > 0 ? [{ key: "2026-07-04", label: "Hari Ini", items }] : [],
  ),
}));

import { useRiwayat } from "../hooks";
import RiwayatPage from "../pages/RiwayatPage";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useRiwayat).mockReturnValue({
    items: [],
    loading: false,
    error: null,
    reload: vi.fn(),
  });
});

describe("RiwayatPage", () => {
  it("renders date preset buttons", () => {
    render(<RiwayatPage />);
    expect(screen.getByText("Hari Ini")).toBeInTheDocument();
    expect(screen.getByText("7 Hari")).toBeInTheDocument();
  });

  it("keeps the kinds behind one button, next to the dates", () => {
    render(<RiwayatPage />);
    expect(screen.queryByText("Transaksi")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pilih jenis" }));
    const kinds = within(screen.getByRole("group", { name: "Jenis perubahan" }));
    expect(kinds.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Semua",
      "Transaksi",
      "Produk",
    ]);
  });

  it("shows loading state", () => {
    vi.mocked(useRiwayat).mockReturnValue({
      items: [],
      loading: true,
      error: null,
      reload: vi.fn(),
    });
    render(<RiwayatPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty state when no items", () => {
    render(<RiwayatPage />);
    expect(screen.getByText("Belum ada aktivitas")).toBeInTheDocument();
  });

  it("shows error message with retry button", () => {
    const reload = vi.fn();
    vi.mocked(useRiwayat).mockReturnValue({
      items: [],
      loading: false,
      error: "Gagal memuat",
      reload,
    });
    render(<RiwayatPage />);
    expect(screen.getByText("Gagal memuat")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba lagi"));
    expect(reload).toHaveBeenCalled();
  });

  it("renders RiwayatCard items when items present", () => {
    vi.mocked(useRiwayat).mockReturnValue({
      items: [
        {
          _id: "h1",
          _type: "history",
          kode: "D-01",
          changed_at: "2026-07-04T10:00:00Z",
        } as never,
      ],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
    render(<RiwayatPage />);
    expect(screen.getByTestId("riwayat-card")).toBeInTheDocument();
  });

  it("shows group date header", () => {
    vi.mocked(useRiwayat).mockReturnValue({
      items: [
        {
          _id: "h1",
          _type: "history",
          kode: "D-01",
          changed_at: "2026-07-04T10:00:00Z",
        } as never,
      ],
      loading: false,
      error: null,
      reload: vi.fn(),
    });
    render(<RiwayatPage />);
    expect(screen.getAllByText("Hari Ini").length).toBeGreaterThanOrEqual(2);
  });

  it("calls useRiwayat with default preset=week", () => {
    render(<RiwayatPage />);
    expect(useRiwayat).toHaveBeenCalledWith(expect.objectContaining({ preset: "week" }));
  });

  it("changes preset when preset button clicked", () => {
    render(<RiwayatPage />);
    fireEvent.click(screen.getByText("Hari Ini"));
    expect(useRiwayat).toHaveBeenCalledWith(expect.objectContaining({ preset: "today" }));
  });

  it("changes the kind, shows it, and clears it", () => {
    render(<RiwayatPage />);
    fireEvent.click(screen.getByRole("button", { name: "Pilih jenis" }));
    fireEvent.click(screen.getByText("Transaksi"));
    expect(useRiwayat).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: "transaksi", preset: "week" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter Transaksi" }));
    expect(useRiwayat).toHaveBeenLastCalledWith(expect.objectContaining({ category: "semua" }));
  });
});
