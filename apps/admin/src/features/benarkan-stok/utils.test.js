import { describe, it, expect } from "vitest";
import {
  sumStokRow,
  buildProducedMap,
  kodeDenganProduksi,
  buildBenarkanStokList,
  ringkasPilihan,
  ringkasAmbil,
  fmtTanggalPendek,
  mapLimit,
} from "./utils";

const PRODUCTS = [
  { kode: "D-116-MIL", nama: "Milky", image: "img", variants: [{ size: "Midi" }] },
  { kode: "D-02-OSK", nama: "Osaka", variants: [{ size: "Midi" }, { size: "Gamis" }] },
  { kode: "D-03-SFN", nama: "Safina", variants: [{ size: "Midi" }] },
];

const STOK_ROWS = [
  { kode: "D-116-MIL", size: "Midi", warna: "HITAM", gudang: 40, cideng: 5, tegalgubug: 0, ngorder: 0, updated_at: "2026-11-01" },
  { kode: "D-116-MIL", size: "Midi", warna: "PUTIH", gudang: 15, cideng: 0, tegalgubug: 12, ngorder: 0, updated_at: "2026-09-01" },
  { kode: "D-02-OSK", size: "Midi", warna: "MERAH", gudang: 10, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
  { kode: "D-02-OSK", size: "Gamis", warna: "_", gudang: 2, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
  { kode: "D-03-SFN", size: "Midi", warna: "HITAM", gudang: 3, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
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
      { kode_produk: "A", sizes: [{ size: "Midi", warna: [{ qty: 2 }] }, { size: "Gamis", warna: [{ qty: 4 }] }] },
      { kode_produk: null, sizes: [{ size: "Midi", warna: [{ qty: 9 }] }] },
      { kode_produk: "B", sizes: [{ size: null, warna: [{ qty: 9 }] }] },
    ]);
    expect(map).toEqual({ A: { Midi: 10, Gamis: 4 } });
  });
});

describe("kodeDenganProduksi", () => {
  it("hanya kode yang ada di produk dan punya produksi > 0", () => {
    const kodes = kodeDenganProduksi({ A: { Midi: 3 }, B: { Midi: 0 }, C: { Midi: 2 } }, [{ kode: "A" }, { kode: "B" }]);
    expect(kodes).toEqual(["A"]);
  });
});

describe("buildBenarkanStokList", () => {
  const { perluDibenarkan, perluDicek } = buildBenarkanStokList(DATA);

  it("memakai rumus yang sama dgn detail produk: seharusnya = Produksi − (Terjual + Dikirim)", () => {
    const mil = perluDibenarkan.find((it) => it.kode === "D-116-MIL");
    expect(mil).toMatchObject({ stok: 72, terjual: 28, dikirim: 0, produksi: 86, target: 58, deficit: 14, sisaKurang: 0, hasilAkhir: 58 });
  });

  it("rencana potong sama dgn planKoreksiStok: gudang dulu, baris paling lama di-update duluan", () => {
    const mil = perluDibenarkan.find((it) => it.kode === "D-116-MIL");
    expect(mil.changes).toEqual([{ warna: "PUTIH", location: "gudang", from: 15, to: 1 }]);
    const putih = mil.warna.find((w) => w.warna === "PUTIH");
    expect(putih).toMatchObject({ total: 27, totalBaru: 13, updatedAt: "2026-09-01" });
    expect(putih.lokasi).toEqual([
      { loc: "gudang", from: 15, to: 1, berubah: true },
      { loc: "tegalgubug", from: 12, to: 12, berubah: false },
    ]);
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
    expect(gamis.warna[0]).toMatchObject({ belumDibagi: true });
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
    });
    expect(list).toEqual([]);
  });
});

describe("buildBenarkanStokList hanyaGudang", () => {
  const data = {
    products: [{ kode: "K", nama: "K", variants: [{ size: "Midi" }] }, { kode: "G0", nama: "G0", variants: [{ size: "Midi" }] }],
    stokRows: [
      { kode: "K", size: "Midi", warna: "HITAM", gudang: 2, cideng: 6, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
      { kode: "G0", size: "Midi", warna: "HITAM", gudang: 0, cideng: 5, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
    ],
    producedByKode: { K: { Midi: 10 }, G0: { Midi: 10 } },
    salesByKode: { K: { Midi: { total: 5 } }, G0: { Midi: { total: 7 } } },
    dikirimByKode: {},
  };

  it("default: gudang dulu lalu pasar, info ambil per lokasi", () => {
    const k = buildBenarkanStokList(data).perluDibenarkan.find((it) => it.kode === "K");
    expect(k).toMatchObject({ deficit: 3, sisaKurang: 0, hanyaGudang: false });
    expect(k.ambil).toEqual([
      { loc: "gudang", total: 2, warna: [{ warna: "HITAM", jumlah: 2 }] },
      { loc: "cideng", total: 1, warna: [{ warna: "HITAM", jumlah: 1 }] },
    ]);
  });

  it("hanyaGudang: pasar tidak dipotong, sisa jadi sisaKurang; gudang kosong -> tidak ada perubahan", () => {
    const { perluDibenarkan } = buildBenarkanStokList(data, { hanyaGudang: true });
    const k = perluDibenarkan.find((it) => it.kode === "K");
    expect(k).toMatchObject({ deficit: 3, sisaKurang: 1, hasilAkhir: 6, hanyaGudang: true });
    expect(k.ambil).toEqual([{ loc: "gudang", total: 2, warna: [{ warna: "HITAM", jumlah: 2 }] }]);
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
      { loc: "gudang", total: 3, warna: [{ warna: "HITAM", jumlah: 2 }, { warna: "tanpa warna", jumlah: 1 }] },
      { loc: "cideng", total: 3, warna: [{ warna: "MERAH", jumlah: 3 }] },
    ]);
    expect(ringkasAmbil(undefined)).toEqual([]);
  });
});

describe("ringkasPilihan", () => {
  it("menghitung produk unik, ukuran, total yang dikurangi, dan sisa", () => {
    expect(
      ringkasPilihan([
        { kode: "A", deficit: 5, sisaKurang: 0, changes: [1] },
        { kode: "A", deficit: 4, sisaKurang: 1, changes: [1] },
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
      hasil.push(n);
      jalan--;
    });
    expect(hasil.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(maks).toBeLessThanOrEqual(2);
  });
});
