import { toast } from "@deera/shared/features/toast/hooks";
import { act, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../test/utils";

vi.mock("./shared/components/ProtectedRoute", () => ({
  default: ({ children }) => <div data-testid="protected">{children}</div>,
}));
vi.mock("./features/auth", () => ({ LoginPage: () => <div>LoginPage</div> }));
vi.mock("./features/produk", () => ({ AdminPage: () => <div>AdminPage</div> }));
vi.mock("./features/beranda", () => ({ BerandaPage: () => <div>BerandaPage</div> }));
vi.mock("./features/history", () => ({ HistoryPage: () => <div>HistoryPage</div> }));
vi.mock("./features/transfer", () => ({ TransferPage: () => <div>TransferPage</div> }));
vi.mock("./features/pengiriman", () => ({ PengirimanPage: () => <div>PengirimanPage</div> }));
vi.mock("./features/stok-opname", () => ({ StokOpnamePage: () => <div>StokOpnamePage</div> }));
vi.mock("./features/benarkan-stok", () => ({
  BenarkanStokPage: () => <div>BenarkanStokPage</div>,
}));
vi.mock("./features/buku-potongan", () => ({
  BukuPotonganPage: () => <div>BukuPotonganPage</div>,
}));
vi.mock("./features/produksi-bahan", () => ({
  ProduksiBahanPage: () => <div>ProduksiBahanPage</div>,
}));
vi.mock("./features/produksi-record", () => ({
  ProduksiRecordPage: () => <div>ProduksiRecordPage</div>,
}));
vi.mock("./features/produksi-hpp", () => ({ ProduksiHPPPage: () => <div>ProduksiHPPPage</div> }));
vi.mock("./features/produksi-sampel", () => ({
  ProduksiSampelPage: () => <div>ProduksiSampelPage</div>,
}));
vi.mock("./features/produksi-jahit", () => ({
  ProduksiJahitPage: () => <div>ProduksiJahitPage</div>,
}));
vi.mock("./features/cmt", () => ({ CmtPage: () => <div>CmtPage</div> }));
vi.mock("./features/analytics", () => ({ AnalyticsPage: () => <div>AnalyticsPage</div> }));
vi.mock("./features/laporan-bep", () => ({ BepPage: () => <div>BepPage</div> }));
vi.mock("./features/laporan-keuangan", () => ({
  KeuanganPage: () => <div>KeuanganPage</div>,
}));
vi.mock("./features/pasar-restock", () => ({
  PasarRestockPage: () => <div>PasarRestockPage</div>,
}));

vi.mock("./features/pelanggan", () => ({ PelangganPage: () => <div>PelangganPage</div> }));
vi.mock("./features/ngorder", () => ({ TokoPage: () => <div>TokoPage</div> }));
vi.mock("./features/blast", () => ({ WaMassalPage: () => <div>WaMassalPage</div> }));
vi.mock("./features/trafik-katalog", () => ({
  TrafikKatalogPage: () => <div>TrafikKatalogPage</div>,
}));

const navMounts = vi.hoisted(() => ({ count: 0 }));
vi.mock("./shared/components/AdminBottomNav", async () => {
  const { useEffect } = await import("react");
  return {
    default: function MockBottomNav() {
      useEffect(() => {
        navMounts.count += 1;
      }, []);
      return <nav aria-label="Menu bawah" />;
    },
  };
});
vi.mock("./shared/components/TransferNotice", () => ({ default: () => <div>TransferNotice</div> }));

import App from "./App";
import { router } from "./router";

async function renderAtPath(path) {
  const result = render(<App />, { wrapper: createWrapper() });
  await router.navigate({ to: path });
  return result;
}

beforeEach(() => {
  vi.clearAllMocks();
  window.history.pushState({}, "", "/");
});

const PAGES = [
  ["/", "BerandaPage"],
  ["/login", "LoginPage"],
  ["/stok/produk", "AdminPage"],
  ["/stok/hitung", "StokOpnamePage"],
  ["/stok/cocokkan", "BukuPotonganPage"],
  ["/stok/cocokkan/massal", "BenarkanStokPage"],
  ["/stok/transfer", "TransferPage"],
  ["/stok/pasar", "PasarRestockPage"],
  ["/produksi/rencana", "ProduksiSampelPage"],
  ["/produksi/batch", "ProduksiRecordPage"],
  ["/produksi/jahit", "ProduksiJahitPage"],
  ["/produksi/vendor", "CmtPage"],
  ["/produksi/bahan", "ProduksiBahanPage"],
  ["/produksi/hpp", "ProduksiHPPPage"],
  ["/penjualan/pelanggan", "PelangganPage"],
  ["/penjualan/ngorder", "TokoPage"],
  ["/laporan/dasbor", "AnalyticsPage"],
  ["/laporan/katalog", "TrafikKatalogPage"],
  ["/laporan/bep", "BepPage"],
  ["/laporan/keuangan", "KeuanganPage"],
  ["/laporan/riwayat", "HistoryPage"],
];

const OLD = [
  ["/stok-opname", "/stok/hitung", "StokOpnamePage"],
  ["/stok-opname/benarkan-stok", "/stok/cocokkan/massal", "BenarkanStokPage"],
  ["/buku-potongan", "/stok/cocokkan", "BukuPotonganPage"],
  ["/transfer", "/stok/transfer", "TransferPage"],
  ["/pasar-restock", "/stok/pasar", "PasarRestockPage"],
  ["/produksi/sampel", "/produksi/rencana", "ProduksiSampelPage"],
  ["/produksi/record", "/produksi/batch", "ProduksiRecordPage"],
  ["/produksi/cmt", "/produksi/vendor", "CmtPage"],
  ["/pelanggan", "/penjualan/pelanggan", "PelangganPage"],
  ["/ngorder", "/penjualan/ngorder", "TokoPage"],
  ["/analytics", "/laporan/dasbor", "AnalyticsPage"],
  ["/trafik", "/laporan/katalog", "TrafikKatalogPage"],
  ["/history", "/laporan/riwayat", "HistoryPage"],
];

describe("App routing", () => {
  it("menu bawah tetap terpasang saat pindah halaman, tidak dimuat ulang", async () => {
    navMounts.count = 0;
    await renderAtPath("/produksi/bahan");
    expect(await screen.findByText("ProduksiBahanPage")).toBeInTheDocument();
    await router.navigate({ to: "/produksi/hpp" });
    expect(await screen.findByText("ProduksiHPPPage")).toBeInTheDocument();
    await router.navigate({ to: "/stok/produk" });
    expect(await screen.findByText("AdminPage")).toBeInTheDocument();
    expect(screen.getAllByRole("navigation", { name: "Menu bawah" })).toHaveLength(1);
    expect(navMounts.count).toBe(1);
  });

  it("one transfer notice serves the first page and the product list", async () => {
    await renderAtPath("/");
    expect(await screen.findByText("BerandaPage")).toBeInTheDocument();
    const notice = screen.getByText("TransferNotice");
    await router.navigate({ to: "/stok/produk" });
    expect(await screen.findByText("AdminPage")).toBeInTheDocument();
    expect(screen.getByText("TransferNotice")).toBe(notice);
  });

  it.each(PAGES)("%s menampilkan %s", async (path, page) => {
    await renderAtPath(path);
    expect(await screen.findByText(page)).toBeInTheDocument();
  });

  it.each([
    ["/stok", "/stok/produk", "AdminPage"],
    ["/produksi", "/produksi/rencana", "ProduksiSampelPage"],
    ["/penjualan", "/penjualan/pelanggan", "PelangganPage"],
    ["/laporan", "/laporan/dasbor", "AnalyticsPage"],
  ])("%s langsung membuka halaman kerja pertama %s", async (path, to, page) => {
    await renderAtPath(path);
    expect(await screen.findByText(page)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(to);
  });

  it.each(OLD)("path lama %s diarahkan ke %s", async (from, to, page) => {
    await renderAtPath(from);
    expect(await screen.findByText(page)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(to);
  });

  it("redirect path lama tetap membawa query", async () => {
    await renderAtPath("/pelanggan?tab=calon");
    expect(await screen.findByText("PelangganPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/penjualan/pelanggan?tab=calon");
  });

  it("/calon-customer diarahkan ke tab Calon di Pelanggan", async () => {
    await renderAtPath("/calon-customer");
    expect(await screen.findByText("PelangganPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/penjualan/pelanggan?tab=calon");
  });

  it("Kirim ke Ekspedisi punya halaman sendiri", async () => {
    await renderAtPath("/stok/ekspedisi");
    expect(await screen.findByText("PengirimanPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/stok/ekspedisi");
  });

  it("a transfer notification opens the waiting ones", async () => {
    await renderAtPath("/transfer");
    expect(router.state.location.href).toBe("/stok/transfer?tab=pending");
  });

  it("link lama tab Pengiriman di Transfer diarahkan ke Kirim ke Ekspedisi", async () => {
    await renderAtPath("/stok/transfer?tab=pengiriman");
    expect(await screen.findByText("PengirimanPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/stok/ekspedisi");
  });

  it("WA Massal punya halaman sendiri", async () => {
    await renderAtPath("/penjualan/wa-massal");
    expect(await screen.findByText("WaMassalPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/penjualan/wa-massal");
  });

  it("link lama tab Blast di Ngorder diarahkan ke WA Massal", async () => {
    await renderAtPath("/ngorder?tab=blast");
    expect(await screen.findByText("WaMassalPage")).toBeInTheDocument();
    expect(router.state.location.href).toBe("/penjualan/wa-massal");
  });

  it("path yang tidak dikenal kembali ke /", async () => {
    await renderAtPath("/produksi/laporan");
    expect(await screen.findByText("BerandaPage")).toBeInTheDocument();
  });

  it("shows messages on every page", async () => {
    await renderAtPath("/stok/transfer");
    act(() => void toast.success("Transfer dibuat."));
    expect(await screen.findByRole("alert")).toHaveTextContent("Transfer dibuat.");
  });
});
