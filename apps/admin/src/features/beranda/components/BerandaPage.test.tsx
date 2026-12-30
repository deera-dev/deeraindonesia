import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { useSearchStore } from "@deera/shared/features/search/store";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

const navigateMock = vi.fn();
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/ProfileMenu", () => ({
  default: () => <div>ProfileMenu</div>,
}));

const state = {};
vi.mock("../hooks", () => ({ useBeranda: () => (state as any).value }));

import BerandaPage from "./BerandaPage";

function base(over = {}) {
  return {
    tindakan: [],
    loadingTindakan: false,
    penjualanKemarin: { omzet: 1250000, pcs: 7, transaksi: 3 },
    loadingPenjualan: false,
    stok: { gudang: 120, cideng: 30, tegalgubug: 12 },
    loadingStok: false,
    notifTerbaru: [],
    ...over,
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <BerandaPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  (state as any).value = base();
});

describe("BerandaPage", () => {
  it("judul Hari ini dan tombol profil", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Hari ini" })).toBeInTheDocument();
    expect(screen.getByText("ProfileMenu")).toBeInTheDocument();
  });

  it("pesan tenang saat tidak ada yang perlu dikerjakan", () => {
    renderPage();
    expect(screen.getByText("Tidak ada yang perlu dikerjakan sekarang.")).toBeInTheDocument();
  });

  it("menampilkan kartu tindakan yang bisa diketuk", () => {
    (state as any).value = base({
      tindakan: [
        {
          key: "transfer",
          label: "2 transfer perlu disetujui",
          to: "/stok/transfer",
          status: "warning",
        },
      ],
    });
    renderPage();
    expect(screen.getByRole("link", { name: /2 transfer perlu disetujui/ })).toHaveAttribute(
      "href",
      "/stok/transfer",
    );
  });

  it("Terima jahitan opens the cards still at the tailors", () => {
    renderPage();
    fireEvent.click(screen.getByRole("link", { name: "Terima jahitan" }));
    expect(useSearchStore.getState().target).toEqual({ page: "/produksi/jahit", tab: "penjahit" });
    act(() => useSearchStore.setState({ target: null }));
  });

  it("tindakan membuka daftar yang dimaksud, bukan tampilan awal halaman", () => {
    const target = { page: "/stok/hitung", tab: "jadwal", open: "gudang" };
    (state as any).value = base({
      tindakan: [
        { key: "hitung", label: "Hitung 3 produk", to: "/stok/hitung", status: "info", target },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByRole("link", { name: /Hitung 3 produk/ }));
    expect(useSearchStore.getState().target).toEqual(target);
    act(() => useSearchStore.setState({ target: null }));
  });

  it("memuat tindakan tampil sebagai Memuat", () => {
    (state as any).value = base({ loadingTindakan: true });
    renderPage();
    expect(screen.getAllByText("Memuat...").length).toBeGreaterThan(0);
  });

  it("tombol cepat menuju halaman yang benar", () => {
    renderPage();
    expect(screen.getByRole("link", { name: "Hitung stok" })).toHaveAttribute(
      "href",
      "/stok/hitung",
    );
    expect(screen.getByRole("link", { name: "Buat transfer" })).toHaveAttribute(
      "href",
      "/stok/transfer?baru=1",
    );
    expect(screen.getByRole("link", { name: "Terima jahitan" })).toHaveAttribute(
      "href",
      "/produksi/jahit",
    );
  });

  it("ringkas penjualan kemarin dan stok per lokasi", () => {
    renderPage();
    expect(screen.getByText("Rp 1.250.000")).toBeInTheDocument();
    expect(screen.getByText("7 pcs · 3 transaksi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Penjualan kemarin/ })).toHaveAttribute(
      "href",
      "/laporan/dasbor",
    );
    expect(screen.getByText("120 pcs")).toBeInTheDocument();
    expect(screen.getByText("Tegalgubug")).toBeInTheDocument();
  });

  it("angka ribuan memakai titik", () => {
    (state as any).value = base({
      penjualanKemarin: { omzet: 6000000, pcs: 1040, transaksi: 1200 },
      stok: { gudang: 5600, cideng: 2240, tegalgubug: 1120 },
    });
    renderPage();
    expect(screen.getByText("5.600 pcs")).toBeInTheDocument();
    expect(screen.getByText("1.040 pcs · 1.200 transaksi")).toBeInTheDocument();
  });

  it("penjualan kosong ditulis Belum ada data", () => {
    (state as any).value = base({ penjualanKemarin: null });
    renderPage();
    expect(screen.getByText("Belum ada data.")).toBeInTheDocument();
  });

  it("notifikasi terbaru tampil dan bisa diketuk, bagian disembunyikan kalau kosong", () => {
    renderPage();
    expect(screen.queryByText("Notifikasi terbaru")).not.toBeInTheDocument();
    (state as any).value = base({
      notifTerbaru: [
        { id: "n1", title: "Transfer baru", body: "Dari Gudang", url: "/stok/transfer" },
      ],
    });
    renderPage();
    expect(screen.getByText("Notifikasi terbaru")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Transfer baru/ }));
    expect(screen.getByRole("link", { name: "Lihat semua" })).toHaveAttribute(
      "href",
      "/notifikasi",
    );
  });

  it("kotak cari membuka pencarian segalanya", () => {
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setReady(true, true));
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /^Cari apa saja/ }));
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.setOpen(false));
  });
});
