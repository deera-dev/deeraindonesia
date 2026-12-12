import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

vi.mock("../../features/notifikasi", () => ({ NotifBell: () => null }));
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(),
}));
vi.mock("@deera/shared/features/theme/hooks", () => ({
  useTheme: vi.fn(),
}));

import { useTheme } from "@deera/shared/features/theme/hooks";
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
  usePendingTransferCount.mockReturnValue(0);
  useTheme.mockReturnValue({ isDark: false, toggleTheme: vi.fn() });
});

describe("AdminSidebar", () => {
  it("renders semua 9 item nav sekaligus (tanpa dipadatkan spt bottom nav mobile)", () => {
    renderSidebar();
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("Produksi")).toBeInTheDocument();
    expect(screen.getByText("Stok")).toBeInTheDocument();
    expect(screen.getByText("Transfer")).toBeInTheDocument();
    expect(screen.getByText("Buku")).toBeInTheDocument();
    expect(screen.getByText("Pelanggan")).toBeInTheDocument();
    expect(screen.getByText("Restock")).toBeInTheDocument();
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByText("Riwayat")).toBeInTheDocument();
  });

  it("Produksi link aktif di /produksi/record", () => {
    renderSidebar("/produksi/record");
    const link = screen.getByRole("link", { name: /produksi/i });
    expect(link).toHaveClass("text-skin-accent-text");
  });

  it("tidak menampilkan badge Transfer saat pending = 0", () => {
    renderSidebar();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("menampilkan badge Transfer saat pending > 0", () => {
    usePendingTransferCount.mockReturnValue(3);
    renderSidebar();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  describe("toggle dark/light mode (satu-satunya tempat di desktop)", () => {
    it("label 'Mode Terang' saat isDark=false", () => {
      renderSidebar();
      expect(screen.getByText("Mode Terang")).toBeInTheDocument();
    });

    it("label 'Mode Gelap' saat isDark=true", () => {
      useTheme.mockReturnValue({ isDark: true, toggleTheme: vi.fn() });
      renderSidebar();
      expect(screen.getByText("Mode Gelap")).toBeInTheDocument();
    });

    it("klik toggle memanggil toggleTheme", () => {
      const toggleTheme = vi.fn();
      useTheme.mockReturnValue({ isDark: false, toggleTheme });
      renderSidebar();
      fireEvent.click(screen.getByRole("button", { name: /aktifkan mode gelap/i }));
      expect(toggleTheme).toHaveBeenCalledTimes(1);
    });
  });
});
