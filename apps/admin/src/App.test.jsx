import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../test/utils";

vi.mock("./shared/components/ProtectedRoute", () => ({
  default: ({ children }) => <div data-testid="protected">{children}</div>,
}));
vi.mock("./features/auth", () => ({ LoginPage: () => <div>LoginPage</div> }));
vi.mock("./features/produk", () => ({ AdminPage: () => <div>AdminPage</div> }));
vi.mock("./features/history", () => ({ HistoryPage: () => <div>HistoryPage</div> }));
vi.mock("./features/transfer", () => ({ TransferPage: () => <div>TransferPage</div> }));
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
vi.mock("./features/pasar-restock", () => ({
  PasarRestockPage: () => <div>PasarRestockPage</div>,
}));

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

describe("App routing", () => {
  it("renders AdminPage at /", async () => {
    await renderAtPath("/");
    expect(await screen.findByText("AdminPage")).toBeInTheDocument();
  });

  it("renders LoginPage at /login", async () => {
    await renderAtPath("/login");
    expect(await screen.findByText("LoginPage")).toBeInTheDocument();
  });

  it("renders HistoryPage at /history", async () => {
    await renderAtPath("/history");
    expect(await screen.findByText("HistoryPage")).toBeInTheDocument();
  });

  it("renders TransferPage at /transfer", async () => {
    await renderAtPath("/transfer");
    expect(await screen.findByText("TransferPage")).toBeInTheDocument();
  });

  it("renders StokOpnamePage at /stok-opname", async () => {
    await renderAtPath("/stok-opname");
    expect(await screen.findByText("StokOpnamePage")).toBeInTheDocument();
  });

  it("renders BenarkanStokPage at /stok-opname/benarkan-stok", async () => {
    await renderAtPath("/stok-opname/benarkan-stok");
    expect(await screen.findByText("BenarkanStokPage")).toBeInTheDocument();
  });

  it("renders BukuPotonganPage at /buku-potongan", async () => {
    await renderAtPath("/buku-potongan");
    expect(await screen.findByText("BukuPotonganPage")).toBeInTheDocument();
  });

  it("renders AnalyticsPage at /analytics", async () => {
    await renderAtPath("/analytics");
    expect(await screen.findByText("AnalyticsPage")).toBeInTheDocument();
  });

  it("renders PasarRestockPage at /pasar-restock", async () => {
    await renderAtPath("/pasar-restock");
    expect(await screen.findByText("PasarRestockPage")).toBeInTheDocument();
  });

  it("redirects /produksi to /produksi/sampel (Planning, tab utama baru — permintaan Denny 2026-08)", async () => {
    await renderAtPath("/produksi");
    expect(await screen.findByText("ProduksiSampelPage")).toBeInTheDocument();
  });

  it("renders ProduksiBahanPage at /produksi/bahan", async () => {
    await renderAtPath("/produksi/bahan");
    expect(await screen.findByText("ProduksiBahanPage")).toBeInTheDocument();
  });

  it("renders ProduksiRecordPage at /produksi/record", async () => {
    await renderAtPath("/produksi/record");
    expect(await screen.findByText("ProduksiRecordPage")).toBeInTheDocument();
  });

  it("renders ProduksiHPPPage at /produksi/hpp", async () => {
    await renderAtPath("/produksi/hpp");
    expect(await screen.findByText("ProduksiHPPPage")).toBeInTheDocument();
  });

  it("redirects unknown /produksi sub-routes (mis. bekas /produksi/laporan, dihapus 2026-07-19) ke /", async () => {
    await renderAtPath("/produksi/laporan");
    expect(await screen.findByText("AdminPage")).toBeInTheDocument();
  });

  it("renders ProduksiSampelPage at /produksi/sampel", async () => {
    await renderAtPath("/produksi/sampel");
    expect(await screen.findByText("ProduksiSampelPage")).toBeInTheDocument();
  });

  it("renders ProduksiJahitPage at /produksi/jahit", async () => {
    await renderAtPath("/produksi/jahit");
    expect(await screen.findByText("ProduksiJahitPage")).toBeInTheDocument();
  });

  it("renders CmtPage at /produksi/cmt", async () => {
    await renderAtPath("/produksi/cmt");
    expect(await screen.findByText("CmtPage")).toBeInTheDocument();
  });

  it("redirects unknown routes to /", async () => {
    await renderAtPath("/unknown-page");
    expect(await screen.findByText("AdminPage")).toBeInTheDocument();
  });
});
