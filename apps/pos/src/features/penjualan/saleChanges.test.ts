import { describe, expect, it } from "vitest";
import { saleChanges, saleChangeText } from "./saleChanges";

const sale = {
  location: "cideng" as const,
  buyer_name: "SITI",
  buyer_hp: null,
  discount: 0,
  total: 290000,
  items: [
    {
      kode: "D-01",
      size: "Midi",
      harga: 100000,
      warna: [
        { nama: "HITAM", qty: 1, breakdown: [{ location: "cideng", qty: 1 }] },
        { nama: "MERAH", qty: 1 },
      ],
    },
    { kode: "D-02", size: "Gamis", harga: 90000, qty: 1, warna: null },
  ],
};
const [first, second] = sale.items;

const texts = (patch: Partial<typeof sale> | Record<string, unknown>) =>
  saleChanges(sale, { ...sale, ...patch }).map(saleChangeText);

describe("saleChanges", () => {
  it("finds nothing when the contents are the same", () => {
    expect(texts({ buyer_hp: "", items: structuredClone(sale.items) })).toEqual([]);
  });

  it("records quantity per color, price, discount, total and buyer", () => {
    expect(
      texts({
        items: [
          {
            ...first,
            harga: 95000,
            warna: [
              { nama: "HITAM", qty: 3 },
              { nama: "PUTIH", qty: 2 },
            ],
          },
          second,
        ],
        discount: 5000,
        total: 560000,
        buyer_name: "SITI A",
        buyer_hp: "0812",
      }),
    ).toEqual([
      "D-01 Midi HITAM: 1 jadi 3 pcs",
      "D-01 Midi MERAH: 1 jadi 0 pcs",
      "D-01 Midi PUTIH: 0 jadi 2 pcs",
      "D-01 Midi: Rp 100.000 jadi Rp 95.000",
      "Diskon: Rp 0 jadi Rp 5.000",
      "Total: Rp 290.000 jadi Rp 560.000",
      "Pembeli: SITI jadi SITI A",
      "No HP: kosong jadi 0812",
    ]);
  });

  it("records a code that was swapped", () => {
    expect(texts({ items: [first, { ...second, kode: "D-03", qty: 2 }] })).toEqual([
      "Hapus D-02 Gamis: 1 pcs × Rp 90.000",
      "Tambah D-03 Gamis: 2 pcs × Rp 90.000",
    ]);
  });

  it("records stock taken from another place, also when the quantity stays", () => {
    const moved = { ...second, breakdown: [{ location: "gudang", qty: 1 }] };
    expect(texts({ items: [first, moved] })).toEqual([
      "D-02 Gamis ambil dari Cideng 1 jadi Gudang 1",
    ]);
  });

  it("keeps two lines of the same code and size apart", () => {
    const twice = { ...sale, items: [second, { ...second, harga: 80000 }] };
    const after = { ...twice, items: [second, { ...second, harga: 80000, qty: 2 }] };
    expect(saleChanges(twice, after).map(saleChangeText)).toEqual(["D-02 Gamis: 1 jadi 2 pcs"]);
  });
});
