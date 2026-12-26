import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

vi.mock("../../features/notifikasi", () => ({ NotifBell: () => null }));
vi.mock("./ProfileMenu", () => ({ default: () => <div>ProfileMenu</div> }));
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(),
}));

import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import AdminSidebar from "./AdminSidebar";

function renderSidebar(pathname = "/") {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <AdminSidebar />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePendingTransferCount).mockReturnValue(0);
});

describe("AdminSidebar", () => {
  it("menampilkan kelompok dan semua sub-halamannya", () => {
    renderSidebar();
    for (const label of ["Produk & Stok", "Produksi", "Penjualan", "Laporan"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Beranda" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Hitung Stok" })).toHaveAttribute(
      "href",
      "/stok/hitung",
    );
    expect(screen.getByRole("link", { name: "CMT" })).toHaveAttribute("href", "/produksi/vendor");
    expect(screen.getByRole("link", { name: "Riwayat Perubahan" })).toHaveAttribute(
      "href",
      "/laporan/riwayat",
    );
  });

  it("menandai sub-halaman yang sedang dibuka", () => {
    renderSidebar("/produksi/batch");
    expect(screen.getByRole("link", { name: "Batch Produksi" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "HPP" })).not.toHaveAttribute("aria-current");
  });

  it("kelompok bisa dilipat dan dibuka lagi", () => {
    renderSidebar();
    const btn = screen.getByRole("button", { name: /Produksi/ });
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "HPP" })).not.toBeInTheDocument();
    fireEvent.click(btn);
    expect(screen.getByRole("link", { name: "HPP" })).toBeInTheDocument();
  });

  it("angka transfer menunggu tampil di Transfer Stok", () => {
    vi.mocked(usePendingTransferCount).mockReturnValue(3);
    renderSidebar();
    expect(screen.getByRole("link", { name: /Transfer Stok/ })).toHaveTextContent("3");
  });

  it("angka tetap terlihat di judul kelompok saat dilipat", () => {
    vi.mocked(usePendingTransferCount).mockReturnValue(3);
    renderSidebar();
    const btn = screen.getByRole("button", { name: /Produk & Stok/ });
    fireEvent.click(btn);
    expect(btn).toHaveTextContent("3");
  });

  it("memuat tombol profil", () => {
    renderSidebar();
    expect(screen.getByText("ProfileMenu")).toBeInTheDocument();
  });
});
