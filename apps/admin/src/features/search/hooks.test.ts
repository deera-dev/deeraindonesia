import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useProducts = vi.fn();
const useSearchRecordsQuery = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts }));
vi.mock("@deera/shared/features/search/queries", () => ({ useSearchRecordsQuery }));

const { useAdminSearchResults } = await import("./hooks");

const product = {
  kode: "D-007-PRS",
  bahan: "Paris",
  warna: ["HITAM", "NAVY", "SAGE", "ARMY", "MILO"],
  discontinued: true,
  image: null,
};
const CUSTOMER = {
  kind: "customer",
  id: "p1",
  title: "Budi",
  detail: null,
  status: null,
  date: null,
};
const answer = (over = {}) => ({
  data: { records: [CUSTOMER], failed: [], isGuess: false },
  isFetching: false,
  isError: false,
  refetch: vi.fn(),
  ...over,
});
const search = (query: string, settled = query) =>
  renderHook(() => useAdminSearchResults(query, settled)).result.current;

beforeEach(() => {
  useProducts.mockReturnValue({ products: [product] });
  useSearchRecordsQuery.mockReturnValue(answer());
});

describe("useAdminSearchResults", () => {
  it("shows products by code, fabric and colour, never by name", () => {
    const [products] = search("d7").groups;
    expect(products!.items).toEqual([
      expect.objectContaining({
        title: "D-007-PRS",
        detail: "Paris · HITAM, NAVY, SAGE, ARMY +1",
        badge: "Sold out",
        target: { page: "/stok/produk", open: "D-007-PRS" },
      }),
    ]);
  });

  it("asks the server with the codes it recognised", () => {
    search("d7");
    expect(useSearchRecordsQuery).toHaveBeenLastCalledWith("admin", "d7", ["D-007-PRS"]);
  });

  it("adds the records of the server", () => {
    expect(search("budi").groups.map((g) => g.key)).toEqual(["products", "customer"]);
  });

  it("keeps products and pages usable when the server fails", () => {
    useSearchRecordsQuery.mockReturnValue(answer({ data: undefined, isError: true }));
    const results = search("d7");
    expect(results.failed).toBe(true);
    expect(results.groups[0]!.items).toHaveLength(1);
  });

  it("says so when one kind could not be read", () => {
    useSearchRecordsQuery.mockReturnValue(
      answer({ data: { records: [], failed: ["shop"], isGuess: false } }),
    );
    expect(search("budi").failed).toBe(true);
  });
});
