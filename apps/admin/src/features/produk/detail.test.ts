import { describe, expect, it } from "vitest";
import { buildSizeStats, buildWarnaStok, checkSize, stockSizes } from "./detail";

const stat = (patch = {}) => ({
  size: "Midi",
  stok: 0,
  terjual: 0,
  retur: 0,
  dikirim: 0,
  produksi: 0,
  reject: 0,
  ...patch,
});

describe("checkSize: stok seharusnya = produksi dikurangi yang laku", () => {
  it("diam kalau cocok, kurang, atau produksi belum dicatat", () => {
    expect(checkSize(stat({ produksi: 14, stok: 10, terjual: 4 }))).toBeNull();
    expect(checkSize(stat({ produksi: 14, stok: 1 }))).toBeNull();
    expect(checkSize(stat({ stok: 10, terjual: 4 }))).toBeNull();
  });

  it("rejects of finishing were cut but are not in stock", () => {
    expect(checkSize(stat({ produksi: 40, reject: 2, stok: 38 }))).toBeNull();
    expect(checkSize(stat({ produksi: 40, reject: 2, stok: 40 }))).toEqual({
      laku: 0,
      seharusnya: 38,
    });
  });

  it("retur mengurangi yang laku, hasil boleh minus", () => {
    expect(checkSize(stat({ produksi: 14, stok: 10, terjual: 8, retur: 3 }))).toEqual({
      laku: 5,
      seharusnya: 9,
    });
    expect(checkSize(stat({ produksi: 14, stok: 10, terjual: 18 }))).toEqual({
      laku: 18,
      seharusnya: -4,
    });
  });
});

describe("buildSizeStats", () => {
  it("tiap ukuran dihitung sendiri, ukuran di luar produk tidak ikut", () => {
    const stats = buildSizeStats(
      { variants: [{ size: "Midi" }, { size: "Gamis" }, { size: "Midi" }] as never },
      {
        gudang: 9,
        cideng: 0,
        tegalgubug: 0,
        sizes: { Midi: { gudang: 2, ngorder: 1 }, Lama: { gudang: 6 } },
      },
      { Midi: { gudang: 1, cideng: 1, tegalgubug: 0, total: 2 } },
      { Gamis: { gudang: 0, cideng: 0, tegalgubug: 0, total: 5 } },
      { Midi: 10 },
      { Gamis: 1 },
      { Midi: 2 },
    );
    expect(stats).toEqual([
      stat({ stok: 3, terjual: 2, produksi: 10, reject: 2 }),
      stat({ size: "Gamis", dikirim: 5, retur: 1 }),
    ]);
  });
});

describe("buildWarnaStok", () => {
  const map = {
    Midi: {
      HITAM: { gudang: 1, cideng: 2, tegalgubug: 0, ngorder: 3 },
      _: { gudang: 4, cideng: 0, tegalgubug: 0 },
    },
    Gamis: { HITAM: { gudang: 5, cideng: 0, tegalgubug: 0 }, LAMA: { gudang: 1 } },
  } as never;

  it("urutan daftar warna, warna lama di belakang, yang tanpa warna paling akhir", () => {
    const rows = buildWarnaStok(map, ["MERAH", "HITAM"]);
    expect(rows.map((r) => [r.warna, r.total])).toEqual([
      ["MERAH", 0],
      ["HITAM", 11],
      ["LAMA", 1],
      ["_", 4],
    ]);
    expect(rows[3]!.pending).toBe(true);
  });

  it("produk tanpa daftar warna tidak punya baris", () => {
    expect(buildWarnaStok(map, [])).toEqual([]);
  });

  it("ukuran lama yang masih punya stok tetap bisa dipilih", () => {
    expect(
      stockSizes(
        { variants: [{ size: "Midi" }] as never },
        { gudang: 0, cideng: 0, tegalgubug: 0, sizes: { Lama: { gudang: 1 } } },
        map,
      ),
    ).toEqual(["Midi", "Lama", "Gamis"]);
  });
});
