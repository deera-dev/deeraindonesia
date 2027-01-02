import { describe, expect, it } from "vitest";
import {
  buildBenarkanStokList,
  buildProducedMap,
  fmtTanggalPendek,
  kodeDenganProduksi,
  mapLimit,
  producedText,
  ringkasAmbil,
  ringkasPilihan,
  sumStokRow,
} from "./utils";

const PRODUCTS = [
  { kode: "D-116-MIL", image: "img", variants: [{ size: "Midi" }] },
  { kode: "D-02-OSK", variants: [{ size: "Midi" }, { size: "Gamis" }] },
  { kode: "D-03-SFN", variants: [{ size: "Midi" }] },
];

const STOK_ROWS = [
  {
    kode: "D-116-MIL",
    size: "Midi",
    warna: "HITAM",
    gudang: 40,
    cideng: 5,
    tegalgubug: 0,
    ngorder: 0,
    updated_at: "2026-11-01",
  },
  {
    kode: "D-116-MIL",
    size: "Midi",
    warna: "PUTIH",
    gudang: 15,
    cideng: 0,
    tegalgubug: 12,
    ngorder: 0,
    updated_at: "2026-09-01",
  },
  {
    kode: "D-02-OSK",
    size: "Midi",
    warna: "MERAH",
    gudang: 10,
    cideng: 0,
    tegalgubug: 0,
    ngorder: 0,
    updated_at: "2026-10-01",
  },
  {
    kode: "D-02-OSK",
    size: "Gamis",
    warna: "_",
    gudang: 2,
    cideng: 0,
    tegalgubug: 0,
    ngorder: 0,
    updated_at: "2026-10-01",
  },
  {
    kode: "D-03-SFN",
    size: "Midi",
    warna: "HITAM",
    gudang: 3,
    cideng: 0,
    tegalgubug: 0,
    ngorder: 0,
    updated_at: "2026-10-01",
  },
];

const DATA = {
  products: PRODUCTS,
  stokRows: STOK_ROWS,
  producedByKode: {
    "D-116-MIL": { Midi: 86 },
    "D-02-OSK": { Midi: 10, Gamis: 5 },
    "D-03-SFN": { Midi: 10 },
  },
  salesByKode: {
    "D-116-MIL": { Midi: { total: 28 } },
    "D-02-OSK": { Midi: { total: 12 }, Gamis: { total: 1 } },
    "D-03-SFN": { Midi: { total: 7 } },
  },
  dikirimByKode: { "D-02-OSK": { Gamis: { total: 3 } } },
};

describe("sumStokRow", () => {
  it("menjumlah 4 lokasi, nilai kosong dianggap 0", () => {
    expect(sumStokRow({ gudang: 2, cideng: 3, tegalgubug: null, ngorder: 1 })).toBe(6);
    expect(sumStokRow(undefined)).toBe(0);
  });
});

describe("buildProducedMap", () => {
  it("menjumlah qty per kode per ukuran dari semua batch", () => {
    const map = buildProducedMap([
      { kode_produk: "A", sizes: [{ size: "Midi", warna: [{ qty: 5 }, { qty: "3" }] }] },
      {
        kode_produk: "A",
        sizes: [
          { size: "Midi", warna: [{ qty: 2 }] },
          { size: "Gamis", warna: [{ qty: 4 }] },
        ],
      },
      { kode_produk: null, sizes: [{ size: "Midi", warna: [{ qty: 9 }] }] },
      { kode_produk: "B", sizes: [{ size: null, warna: [{ qty: 9 }] }] },
    ]);
    expect(map).toEqual({ A: { Midi: 10, Gamis: 4 } });
  });
});

describe("kodeDenganProduksi", () => {
  it("hanya kode yang ada di produk dan punya produksi > 0", () => {
    const kodes = kodeDenganProduksi({ A: { Midi: 3 }, B: { Midi: 0 }, C: { Midi: 2 } }, [
      { kode: "A" },
      { kode: "B" },
    ]);
    expect(kodes).toEqual(["A"]);
  });
});

describe("buildBenarkanStokList", () => {
  const { perluDibenarkan, perluDicek } = buildBenarkanStokList(DATA as never);

  it("memakai rumus yang sama dgn detail produk: seharusnya = Produksi − (Terjual + Dikirim)", () => {
    const mil = perluDibenarkan.find((it) => it.kode === "D-116-MIL");
    expect(mil).toMatchObject({
      stok: 72,
      terjual: 28,
      dikirim: 0,
      produksi: 86,
      target: 58,
      deficit: 14,
      sisaKurang: 0,
      hasilAkhir: 58,
    });
  });

  it("tanpa Buku Potongan: warna yang stoknya paling banyak dipotong duluan (rata), Gudang dulu", () => {
    const mil = perluDibenarkan.find((it) => it.kode === "D-116-MIL");
    expect(mil!.pakaiPola).toBe(false);
    expect(mil!.changes).toEqual([{ warna: "HITAM", location: "gudang", from: 40, to: 26 }]);
    const hitam = mil!.warna.find((w) => w.warna === "HITAM");
    expect(hitam).toMatchObject({ total: 45, totalBaru: 31 });
    const putih = mil!.warna.find((w) => w.warna === "PUTIH");
    expect(putih!.lokasi).toEqual([
      { loc: "gudang", from: 15, to: 15, berubah: false },
      { loc: "tegalgubug", from: 12, to: 12, berubah: false },
    ]);
  });

  it("dengan Buku Potongan: potongan per warna mengikuti kelebihan tiap warna", () => {
    const pola = {
      expectedRows: [
        { kode: "D-116-MIL", size: "Midi", warna: "HITAM", expected_qty: 46 },
        { kode: "D-116-MIL", size: "Midi", warna: "PUTIH", expected_qty: 40 },
      ],
      soldMap: { "D-116-MIL": { Midi: { HITAM: 10, PUTIH: 18 } } },
      dikirimMap: {},
    };
    const { perluDibenarkan: list } = buildBenarkanStokList({ ...DATA, pola } as never);
    const mil = list.find((it) => it.kode === "D-116-MIL");
    expect(mil!.pakaiPola).toBe(true);
    expect(mil!.targetWarna).toEqual({ HITAM: 36, PUTIH: 22 });
    expect(mil!.changes).toEqual([
      { warna: "HITAM", location: "gudang", from: 40, to: 31 },
      { warna: "PUTIH", location: "gudang", from: 15, to: 10 },
    ]);
  });

  it("rejects of finishing were never in stock, so they come off as well", () => {
    const rejects = (HITAM: number) => ({
      expectedRows: [],
      soldMap: {},
      dikirimMap: {},
      rejectMap: { "D-116-MIL": { Midi: { HITAM } }, "D-03-SFN": { Midi: { HITAM: 1 } } },
    });
    const { perluDibenarkan: list } = buildBenarkanStokList({ ...DATA, pola: rejects(2) } as never);
    expect(list.find((it) => it.kode === "D-116-MIL")).toMatchObject({
      reject: 2,
      target: 56,
      deficit: 16,
    });
    // Matched production exactly, but one of those pieces was rejected.
    expect(list.find((it) => it.kode === "D-03-SFN")).toMatchObject({ target: 2, deficit: 1 });
    expect(producedText({ produksi: 86, reject: 2 })).toBe("produksi 86 dikurangi reject 2");
    expect(producedText({ produksi: 86, reject: 0 })).toBe("produksi 86");
  });

  it("retur mengurangi Terjual sebelum menghitung stok seharusnya", () => {
    const { perluDibenarkan: list } = buildBenarkanStokList({
      ...DATA,
      returByKode: { "D-116-MIL": { Midi: 4 } },
    } as never);
    const mil = list.find((it) => it.kode === "D-116-MIL");
    expect(mil).toMatchObject({ terjual: 28, retur: 4, sudahLaku: 24, target: 62, deficit: 10 });
  });

  it("ukuran yang stoknya sudah pas atau kurang tidak masuk daftar", () => {
    expect(perluDibenarkan.find((it) => it.kode === "D-03-SFN")).toBeUndefined();
    expect(perluDicek.find((it) => it.kode === "D-03-SFN")).toBeUndefined();
  });

  it("Terjual + Dikirim melebihi Produksi masuk 'perlu dicek', tidak dibenarkan", () => {
    expect(perluDicek.map((it) => it.id)).toEqual(["D-02-OSK|Midi"]);
    expect(perluDicek[0]).toMatchObject({ target: -2, multiSize: true });
  });

  it("stok yang belum dibagi warna ditandai", () => {
    const gamis = perluDibenarkan.find((it) => it.id === "D-02-OSK|Gamis");
    expect(gamis).toMatchObject({ target: 1, deficit: 1, adaBelumDibagi: true });
    expect(gamis!.warna[0]).toMatchObject({ belumDibagi: true });
  });

  it("diurutkan dari selisih terbesar", () => {
    expect(perluDibenarkan.map((it) => it.id)).toEqual(["D-116-MIL|Midi", "D-02-OSK|Gamis"]);
  });

  it("tanpa baris stok -> tidak ada yang perlu dibenarkan", () => {
    const { perluDibenarkan: list } = buildBenarkanStokList({
      products: [{ kode: "X", variants: [{ size: "Midi" }] }],
      stokRows: [],
      producedByKode: { X: { Midi: 5 } },
      salesByKode: {},
      dikirimByKode: {},
    } as never);
    expect(list).toEqual([]);
  });
});

describe("buildBenarkanStokList hanyaGudang", () => {
  const data = {
    products: [
      { kode: "K", variants: [{ size: "Midi" }] },
      { kode: "G0", variants: [{ size: "Midi" }] },
    ],
    stokRows: [
      {
        kode: "K",
        size: "Midi",
        warna: "HITAM",
        gudang: 2,
        cideng: 6,
        tegalgubug: 0,
        ngorder: 0,
        updated_at: "2026-10-01",
      },
      {
        kode: "G0",
        size: "Midi",
        warna: "HITAM",
        gudang: 0,
        cideng: 5,
        tegalgubug: 0,
        ngorder: 0,
        updated_at: "2026-10-01",
      },
    ],
    producedByKode: { K: { Midi: 10 }, G0: { Midi: 10 } },
    salesByKode: { K: { Midi: { total: 5 } }, G0: { Midi: { total: 7 } } },
    dikirimByKode: {},
  };

  it("default: gudang dulu lalu pasar, info ambil per lokasi", () => {
    const k = buildBenarkanStokList(data as never).perluDibenarkan.find((it) => it.kode === "K");
    expect(k).toMatchObject({ deficit: 3, sisaKurang: 0, hanyaGudang: false });
    expect(k!.ambil).toEqual([
      { loc: "gudang", total: 2, warna: [{ warna: "HITAM", jumlah: 2 }] },
      { loc: "cideng", total: 1, warna: [{ warna: "HITAM", jumlah: 1 }] },
    ]);
  });

  it("hanyaGudang: pasar tidak dipotong, sisa jadi sisaKurang; gudang kosong -> tidak ada perubahan", () => {
    const { perluDibenarkan } = buildBenarkanStokList(data as never, { hanyaGudang: true });
    const k = perluDibenarkan.find((it) => it.kode === "K");
    expect(k).toMatchObject({ deficit: 3, sisaKurang: 1, hasilAkhir: 6, hanyaGudang: true });
    expect(k!.ambil).toEqual([{ loc: "gudang", total: 2, warna: [{ warna: "HITAM", jumlah: 2 }] }]);
    const g0 = perluDibenarkan.find((it) => it.kode === "G0");
    expect(g0).toMatchObject({ changes: [], sisaKurang: 2, ambil: [] });
  });
});

describe("ringkasAmbil", () => {
  it("kelompokkan per lokasi (urutan Gudang, Cideng, Tegalgubug, Ngorder) dengan rincian warna", () => {
    expect(
      ringkasAmbil([
        { warna: "MERAH", location: "cideng", from: 5, to: 2 },
        { warna: "HITAM", location: "gudang", from: 3, to: 1 },
        { warna: "_", location: "gudang", from: 1, to: 0 },
      ]),
    ).toEqual([
      {
        loc: "gudang",
        total: 3,
        warna: [
          { warna: "HITAM", jumlah: 2 },
          { warna: "tanpa warna", jumlah: 1 },
        ],
      },
      { loc: "cideng", total: 3, warna: [{ warna: "MERAH", jumlah: 3 }] },
    ]);
    expect(ringkasAmbil(undefined)).toEqual([]);
  });
});

describe("ringkasPilihan", () => {
  it("menghitung produk unik, ukuran, total yang dikurangi, dan sisa", () => {
    expect(
      ringkasPilihan([
        { kode: "A", deficit: 5, sisaKurang: 0, changes: [1] as never },
        { kode: "A", deficit: 4, sisaKurang: 1, changes: [1] as never },
        { kode: "B", deficit: 2, sisaKurang: 2, changes: [] },
      ]),
    ).toEqual({ produk: 2, ukuran: 3, totalKurang: 8, sisaKurang: 3, bisaDiterapkan: 2 });
  });
});

describe("fmtTanggalPendek", () => {
  it("null -> 'belum pernah', tanggal tidak valid -> '-'", () => {
    expect(fmtTanggalPendek(null)).toBe("belum pernah");
    expect(fmtTanggalPendek("bukan tanggal")).toBe("-");
    expect(fmtTanggalPendek("2026-09-01T00:00:00Z")).toMatch(/2026/);
  });
});

describe("mapLimit", () => {
  it("memproses semua item dengan batas paralel", async () => {
    let jalan = 0;
    let maks = 0;
    const hasil = [];
    await mapLimit([1, 2, 3, 4, 5], 2, async (n) => {
      jalan++;
      maks = Math.max(maks, jalan);
      await new Promise((r) => setTimeout(r, 1));
      hasil.push(n as never);
      jalan--;
    });
    expect(hasil.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(maks).toBeLessThanOrEqual(2);
  });
});
