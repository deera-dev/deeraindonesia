import { describe, expect, it } from "vitest";
import { batch, oskelin, seeded, template, wolfis } from "./components/hppTestKit";
import { mergeSpreads } from "./extraSpread";
import { newProdukEntry } from "./formUtils";
import { copyBahan, copyCosts, fabricLetters, similarTemplates, startKodes } from "./similarUtils";
import { activeHppFilters, calcQtyPerBaju, kodesWithoutHpp } from "./utils";

const usage = (warnas: string[], bahan = [oskelin]) => {
  const [b] = copyBahan([], template({ bahan_items: bahan }), warnas);
  return { rows: b!.warna_qtys!.map((w) => w.qty), perBaju: calcQtyPerBaju(b!) };
};
const perBaju = calcQtyPerBaju(oskelin);

describe("fabricLetters", () => {
  it("reads the letters after the number", () => {
    expect(fabricLetters("d-117-rtw")).toBe("RTW");
    expect(fabricLetters("D117")).toBe("");
  });
});

describe("similarTemplates", () => {
  it("leaves out unfilled codes, codes in the form and other fabrics", () => {
    const found = similarTemplates(
      [
        template(),
        seeded("D-05-OSK"),
        template({ kode_produk: "D-06-RYN" }),
        template({ kode_produk: "D-04-OSK" }),
      ],
      ["D-07-OSK"],
      [],
    );
    expect(found.map((s) => s.tpl.kode_produk)).toEqual(["D-04-OSK"]);
  });
});

describe("copyBahan", () => {
  it("keeps the amount per piece when there are as many colours", () => {
    expect(usage(["PUTIH", "HITAM"])).toEqual({ rows: [5, 4], perBaju });
  });

  it("scales even usage to another number of colours, same amount per piece", () => {
    const even = {
      ...oskelin,
      untuk_n_baju: 4,
      warna_qtys: [
        { warna: "HITAM", qty: 4 },
        { warna: "MERAH", qty: 4 },
      ],
    };
    const [b] = copyBahan([], template({ bahan_items: [even] }), ["A", "B", "C"]);
    expect(b).toMatchObject({ untuk_n_baju: 6, qty_dipakai: "12" });
    expect(calcQtyPerBaju(b!)).toBeCloseTo(calcQtyPerBaju({ ...even, qty_dipakai: 8 }), 10);
  });

  it("leaves usage empty when it can't be split evenly", () => {
    expect(usage(["A", "B", "C"])).toEqual({ rows: ["", "", ""], perBaju: 0 });
  });

  it("keeps the source's rows for a product without colours", () => {
    expect(usage([])).toEqual({ rows: [4, 5], perBaju });
  });

  it("adds fabrics the cut didn't record, and only those carry a copied price", () => {
    const own = seeded("D-09-OSK").bahan_items.map((b) => ({ ...b, harga_satuan: 23000 }));
    const items = copyBahan(own, template({ bahan_items: [wolfis, oskelin] }), ["HITAM", "MERAH"]);
    expect(items.map((b) => [b.nama_bahan, b.harga_satuan, b.priceFrom])).toEqual([
      ["Oskelin", 23000, undefined],
      ["Wolfis", 15000, "D-07-OSK"],
    ]);
  });
});

it("a copied code's own extra spread stays with that code", () => {
  const extra = { ...wolfis, qty_dipakai: 4, untuk_n_baju: 2, qty_per_baju: 2, subtotal: 30000 };
  const tpl = template({ bahan_items: mergeSpreads([wolfis], [extra]) });
  expect(copyBahan([], tpl, [])).toEqual([
    expect.objectContaining({ nama_bahan: "Wolfis", qty_per_baju: 0.75, subtotal: 11250 }),
  ]);
});

describe("copyCosts", () => {
  it("never copies the studio count", () => {
    expect(copyCosts(newProdukEntry("D-09-OSK"), template({ jumlah_baju_studio: 60 }))).toEqual({
      kode: "D-09-OSK",
      upah_jahit: 30000,
      bordir: 5000,
      jumlah_baju_studio: "",
      kancing_qty: 2,
      kancing_extra: template().kancing_extra,
      extra_bahan: [],
    });
  });
});

describe("startKodes", () => {
  const batches = ["A", "B", "C", "D"].map((k) => batch(k));

  it("takes along codes of the same batch and fabric that have no HPP yet", () => {
    const templates = [
      seeded("A"),
      seeded("B"),
      seeded("C", [wolfis]),
      template({ kode_produk: "D" }),
    ];
    expect(startKodes("A", batches, templates)).toEqual(["A", "B"]);
  });
});

describe("kodesWithoutHpp", () => {
  it("counts all cuts of a code and puts the last cut on top", () => {
    const { cut, notCut } = kodesWithoutHpp(
      [
        batch("A", { tanggal_produksi: "2026-12-01" }),
        batch("B", { tanggal_produksi: "2026-12-05" }),
        batch("A", { tanggal_produksi: "2026-12-10" }),
        batch("C"),
      ],
      [seeded("A"), template({ kode_produk: "C" })],
      [{ kode: "A" }, { kode: "C" }, { kode: "Z" }],
    );
    expect(cut).toEqual([
      { kode: "A", pcs: 30, tanggal: "2026-12-10" },
      { kode: "B", pcs: 15, tanggal: "2026-12-05" },
    ]);
    expect(notCut.map((k) => k.kode)).toEqual(["Z"]);
  });
});

describe("activeHppFilters", () => {
  it("names each filter in use with how to clear it", () => {
    expect(activeHppFilters({ hppMin: "", hppMax: "", sort: "terbaru" })).toEqual([]);
    expect(activeHppFilters({ hppMin: "", hppMax: "90000", sort: "kode-az" })).toEqual([
      { key: "sort", label: "Kode A ke Z", clear: { sort: "terbaru" } },
      {
        key: "hpp",
        label: "HPP berapa pun sampai Rp 90.000",
        clear: { hppMin: "", hppMax: "" },
      },
    ]);
  });
});
