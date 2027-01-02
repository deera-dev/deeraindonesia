import type { Product } from "@deera/shared/features/products/schema";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import ProductDetailModal from "./ProductDetailModal";

const none = { isLoading: false, data: {} };
vi.mock("../hooks", () => ({
  useProductBadgeHistory: () => [],
  useProductAchievements: () => [],
  useProductBadgeReason: () => null,
  useStokWarnaByKode: () => ({ stokWarnaMap: {}, loading: false }),
  useSalesByKode: () => none,
  useDikirimByKode: () => none,
  useReturBySize: () => ({ ...none, returBySize: {} }),
  useRejectBySize: () => ({ ...none, rejectBySize: {} }),
  useProducedByKode: () => ({ ...none, producedBySize: {} }),
  useSalesDetailByKode: () => ({ ...none, data: [] }),
}));
vi.mock("../useShareProduct", () => ({ useShareProduct: () => ({ share: vi.fn(), sent: false }) }));

afterEach(() => vi.unstubAllGlobals());

const product = (kode: string) =>
  ({
    kode,
    image: null,
    warna: [],
    variants: [
      { size: "Midi", harga: 200000 },
      { size: "Gamis", harga: 230000 },
    ],
  }) as unknown as Product;
const stok = {
  gudang: 5,
  cideng: 0,
  tegalgubug: 0,
  sizes: { Midi: { gudang: 2 }, Gamis: { gudang: 3 } },
} as never;
const detail = (kode: string) => (
  <ProductDetailModal product={product(kode)} stok={stok} onClose={vi.fn()} onEdit={vi.fn()} />
);

it("stands beside the photos, and the next product starts at its first size again", () => {
  stubScreenWidth(1440);
  const { rerender, unmount } = render(detail("D-01-OSK"));
  expect(document.documentElement.dataset.dock).toBe("default");
  expect(screen.getByText("Semua lokasi")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Gamis, 3" }));
  rerender(detail("D-02-OSK"));
  expect(screen.getByRole("dialog", { name: "D-02-OSK" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Midi, 2" })).toHaveAttribute("aria-pressed", "true");
  unmount();
  expect(document.documentElement.dataset.dock).toBeUndefined();
});
