import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("./features/product-catalog", () => ({
  CatalogPage: () => <div>CATALOG-PAGE</div>,
}));
vi.mock("./features/product-detail", () => ({
  ProductDetailPage: () => <div>PRODUCT-DETAIL-PAGE</div>,
}));
vi.mock("./features/favorites", () => ({
  FavoritesPage: () => <div>FAVORITES-PAGE</div>,
}));
vi.mock("./features/market", () => ({
  MarketPage: () => <div>MARKET-PAGE</div>,
}));

const { default: App } = await import("./App");

function renderAt(path) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("App routing", () => {
  it("redirect dari / ke /catalog", () => {
    renderAt("/");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/catalog");
  });

  it("QR /q/:kode dialihkan ke /code/:kode", () => {
    renderAt("/q/D-07-OSK");
    expect(screen.getByText("PRODUCT-DETAIL-PAGE")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/code/D-07-OSK");
  });

  it("QR struk /s dialihkan ke /catalog", () => {
    renderAt("/s");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/catalog");
  });

  it("barcode kartu jahit /j/:id dialihkan ke /catalog", () => {
    renderAt("/j/11111111-2222-3333-4444-555555555555");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/catalog");
  });

  it("render CatalogPage di /catalog", () => {
    renderAt("/catalog");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
  });

  it("render ProductDetailPage di /code/:kode", () => {
    renderAt("/code/D-07-OSK");
    expect(screen.getByText("PRODUCT-DETAIL-PAGE")).toBeInTheDocument();
  });

  it("renders MarketPage at /pasar/:slug", () => {
    renderAt("/pasar/tegalgubug");
    expect(screen.getByText("MARKET-PAGE")).toBeInTheDocument();
  });

  it("redirect ke /catalog untuk path yang tidak dikenal", () => {
    renderAt("/halaman-tidak-ada");
    expect(screen.getByText("CATALOG-PAGE")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/catalog");
  });

  it("render FavoritesPage di /favorit", () => {
    renderAt("/favorit");
    expect(screen.getByText("FAVORITES-PAGE")).toBeInTheDocument();
  });
});
