import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => ({ products: [] }) }));

const { firstUkuranBerharga } = await import("./useBlastFotoProduk");

describe("firstUkuranBerharga", () => {
  it("memilih ukuran pertama yang sudah punya harga", () => {
    expect(
      firstUkuranBerharga({
        variants: [
          { size: "Midi", harga: 0 },
          { size: "Gamis", harga: 150000 },
        ],
      }),
    ).toBe("Gamis");
  });

  it("tanpa harga sama sekali mengembalikan null", () => {
    expect(firstUkuranBerharga({ variants: [{ size: "Midi", harga: 0 }] })).toBeNull();
    expect(firstUkuranBerharga({})).toBeNull();
  });
});
