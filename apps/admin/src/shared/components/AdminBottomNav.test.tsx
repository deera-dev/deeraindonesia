import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(),
}));

import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import AdminBottomNav from "./AdminBottomNav";

function renderNav(pathname = "/") {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <AdminBottomNav />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePendingTransferCount).mockReturnValue(0);
});

describe("AdminBottomNav — 5 kelompok", () => {
  it("menampilkan tepat 5 kelompok tanpa menu Lainnya", () => {
    renderNav();
    const labels = screen.getAllByRole("link").map((l) => l.textContent);
    expect(labels).toEqual(["Beranda", "Produk & Stok", "Produksi", "Penjualan", "Laporan"]);
    expect(screen.queryByText("Lainnya")).not.toBeInTheDocument();
  });

  it("tiap kelompok langsung menuju halaman kerja pertamanya", () => {
    renderNav();
    const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(hrefs).toEqual([
      "/",
      "/stok/produk",
      "/produksi/rencana",
      "/penjualan/pelanggan",
      "/laporan/dasbor",
    ]);
  });

  it.each([
    ["/", "Beranda"],
    ["/stok/transfer", "Produk & Stok"],
    ["/produksi/batch", "Produksi"],
    ["/penjualan/ngorder", "Penjualan"],
    ["/laporan/riwayat", "Laporan"],
  ])("di %s yang aktif hanya %s", (path, label) => {
    renderNav(path);
    const active = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current"));
    expect(active.map((l) => l.textContent)).toEqual([label]);
  });

  it("Beranda tidak aktif di halaman lain", () => {
    renderNav("/stok/hitung");
    expect(screen.getByRole("link", { name: "Beranda" })).not.toHaveAttribute("aria-current");
  });

  it("angka transfer menunggu tampil di Produk & Stok", () => {
    vi.mocked(usePendingTransferCount).mockReturnValue(12);
    renderNav();
    expect(screen.getByRole("link", { name: /Produk & Stok/ })).toHaveTextContent("9+");
  });

  it("tidak ada angka saat tidak ada yang menunggu", () => {
    renderNav();
    expect(screen.getByRole("link", { name: "Produk & Stok" })).toHaveTextContent(
      /^Produk & Stok$/,
    );
  });
});
