import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

vi.mock("../../features/notifikasi", () => ({ NotifBell: () => null }));
vi.mock("./ProfileMenu", () => ({ default: () => null }));
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(),
}));

import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import ProduksiLayout from "./ProduksiLayout";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePendingTransferCount).mockReturnValue(0);
});

function renderLayout(props = {}, pathname = "/produksi/bahan") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[pathname]}>
        <ProduksiLayout {...props}>
          <div>page content</div>
        </ProduksiLayout>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ProduksiLayout", () => {
  it("judul halaman diambil dari menu (Bahan), tanpa subjudul", () => {
    renderLayout({}, "/produksi/bahan");
    expect(screen.getByRole("heading", { name: "Bahan" })).toBeInTheDocument();
    expect(screen.queryByText("Catat pembelian, pinjaman, dan sisa bahan.")).toBeNull();
  });

  it("judul memakai istilah baru: Rencana & Sampel dan Batch Produksi", () => {
    renderLayout({}, "/produksi/rencana");
    expect(screen.getByRole("heading", { name: "Rencana & Sampel" })).toBeInTheDocument();
  });

  it("renders all sub-nav chips (TANPA 'Laporan' — dipindah ke Analytics 2026-07-19)", () => {
    renderLayout();
    const nav = screen.getByRole("navigation", { name: "Halaman Produksi" });
    const labels = within(nav)
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(labels).toEqual([
      "Rencana & Sampel",
      "Batch Produksi",
      "Jahit Tim Sendiri",
      "CMT",
      "Bahan",
      "HPP",
    ]);
  });

  it("highlights active sub-nav at /produksi/bahan", () => {
    renderLayout({}, "/produksi/bahan");
    const nav = screen.getByRole("navigation", { name: "Halaman Produksi" });
    const bahanLink = within(nav).getByRole("button", { name: "Bahan" });
    expect(bahanLink).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("button", { name: "HPP" })).not.toHaveAttribute("aria-current");
  });

  it("highlights active sub-nav at /produksi/hpp", () => {
    renderLayout({}, "/produksi/hpp");
    const nav = screen.getByRole("navigation", { name: "Halaman Produksi" });
    expect(within(nav).getByRole("button", { name: "HPP" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("renders children", () => {
    renderLayout();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("renders headerAction when provided", () => {
    renderLayout({ headerAction: <button>ActionBtn</button> });
    expect(screen.getByText("ActionBtn")).toBeInTheDocument();
  });

  it("tidak memasang menu utama sendiri, menu dipasang sekali di kerangka aplikasi", () => {
    renderLayout();
    expect(screen.queryByRole("navigation", { name: "Menu utama" })).toBeNull();
  });

  it("renders BackToTop TEPAT SATU KALI (redesign 2026-07 — dulu tiap halaman Produksi menambahkannya sendiri, 2 dari 5 malah dobel)", () => {
    renderLayout();
    const btns = screen
      .getAllByRole("button", { hidden: true })
      .filter((b) => b.getAttribute("aria-label") === "Kembali ke atas");
    expect(btns).toHaveLength(1);
  });
});
