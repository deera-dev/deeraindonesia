import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import type { PosProduct } from "../../../shared/types";
import ProductList from "./ProductList";

vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (url: string) => url }));

const product: PosProduct = {
  kode: "D-01",
  hpp: 80000,
  image: "img.jpg",
  warna: ["HITAM", "MERAH"],
  variants: [
    { size: "Midi", harga: 100000 },
    { size: "Gamis", harga: 120000 },
  ],
  stokByWarna: {
    Midi: { HITAM: { gudang: 3 }, MERAH: { gudang: 2 } },
    Gamis: { HITAM: { gudang: 4 }, MERAH: { gudang: 0 } },
  },
};

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("ProductList on a laptop", () => {
  it("puts price, pieces and seri of a size on two lines beside its button", () => {
    const onAddSeri = vi.fn();
    render(
      <ProductList
        products={[product]}
        cart={[]}
        showPhotos={false}
        location="gudang"
        loading={false}
        gabungan={false}
        onOpen={vi.fn()}
        onAddSeri={onAddSeri}
        onRemoveSeri={vi.fn()}
      />,
    );
    const midi = screen.getByText("Midi").closest("div") as HTMLElement;
    expect([...midi.children].map((line) => line.textContent)).toEqual([
      "MidiRp 100.000",
      "5 pcs,cukup 2 seri",
    ]);
    expect(screen.getByText("4 seri isi 1 warna")).toHaveClass("text-aurum-warning");
    fireEvent.click(screen.getByRole("button", { name: "+ Seri D-01 Midi" }));
    expect(onAddSeri).toHaveBeenCalledWith(product, product.variants?.[0]);
  });
});
