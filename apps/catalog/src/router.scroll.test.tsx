import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const products = Array.from({ length: 12 }, (_, i) => ({
  kode: `D-${i + 1}`,
  image: `${i + 1}.jpg`,
  created_at: `2026-01-${String(28 - i).padStart(2, "0")}`,
}));
vi.mock("./shared/products/hooks", () => ({
  useProducts: () => ({ products, loading: false, error: null }),
  useProduct: (kode: string) => ({
    product: products.find((p) => p.kode === kode) ?? null,
    loading: false,
    error: null,
  }),
}));
vi.mock("./features/product-catalog/queries", () => {
  const empty = () => ({ data: undefined });
  return {
    useSoldOutKodesQuery: empty,
    useLimitedStokKodesQuery: empty,
    useBaruKodesQuery: empty,
    useTerlarisKodesQuery: empty,
  };
});
vi.mock("./features/analytics", () => ({ usePageTracking: vi.fn(), trackEvent: vi.fn() }));

import App from "./App";
import { router } from "./router";

const OLD_TILE_Y = 9999;
const settle = () => act(() => new Promise((r) => setTimeout(r, 60)));

function scrollBy(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  document.dispatchEvent(new Event("scroll"));
}

async function click(el: HTMLElement) {
  fireEvent.click(el);
  await settle();
}

const openTile = (kode: string) =>
  click(screen.getByRole("link", { name: new RegExp(`${kode}$`) }));

beforeEach(async () => {
  window.scrollTo = vi.fn((x: number | ScrollToOptions, y?: number) =>
    scrollBy(typeof x === "number" ? (y ?? 0) : (x.top ?? 0)),
  ) as never;
  Element.prototype.scrollIntoView = vi.fn(() => scrollBy(OLD_TILE_Y));
  localStorage.setItem(
    "deera-catalog-visit-us",
    JSON.stringify({ state: { seen: true, lastShownDate: null }, version: 0 }),
  );
  render(<App />);
  await act(() => router.navigate({ to: "/catalog" }));
  await settle();
  act(() => scrollBy(1500));
});

it("goes back to the same place in the grid with the back button", async () => {
  await openTile("D-5");
  expect(window.location.pathname).toBe("/code/D-5");
  expect(window.scrollY).toBe(0);
  act(() => window.history.back());
  await settle();
  expect(window.location.pathname).toBe("/catalog");
  expect(window.scrollY).toBe(1500);
  expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
});

it("goes back to the same place with the arrow on the product photo", async () => {
  await openTile("D-5");
  await click(screen.getByRole("link", { name: "Kembali ke katalog" }));
  expect(window.location.pathname).toBe("/catalog");
  expect(window.scrollY).toBe(1500);
});

it("returns from Favorit to where the grid was, not to a tile opened earlier", async () => {
  await openTile("D-5");
  await click(screen.getByRole("link", { name: "Kembali ke katalog" }));
  act(() => scrollBy(300));
  await act(() => router.navigate({ to: "/favorit" }));
  await settle();
  await click(screen.getByRole("link", { name: "← Katalog" }));
  expect(window.location.pathname).toBe("/catalog");
  expect(window.scrollY).toBe(300);
});
