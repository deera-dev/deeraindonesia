import { describe, expect, it } from "vitest";
import { addDays, buildPerluTindakan, fmtRupiah, pasarBesok, sumStokPerLokasi } from "./utils";

const kosong = {
  transferMenunggu: 0,
  jahitBelumDiterima: 0,
  tagihanSegera: 0,
  sampelMenunggu: 0,
  hitungStokGudang: 0,
  pasarBesok: null,
};

describe("buildPerluTindakan", () => {
  it("kosong kalau tidak ada yang perlu dikerjakan", () => {
    expect(buildPerluTindakan(kosong)).toEqual([]);
  });

  it("hanya memuat kartu yang ada isinya, urut dari yang paling mendesak", () => {
    const items = buildPerluTindakan({
      ...kosong,
      transferMenunggu: 2,
      sampelMenunggu: 1,
      pasarBesok: "Cideng",
    });
    expect(items.map((i) => i.key)).toEqual(["transfer", "sampel", "pasar"]);
    expect(items.map((i) => i.target?.tab)).toEqual(["pending", "perlu", undefined]);
    expect(items[0]).toMatchObject({
      label: "2 transfer perlu disetujui",
      to: "/stok/transfer",
      status: "warning",
    });
    expect(items[2]?.label).toBe("Siapkan barang ke Cideng");
  });

  it("tiap kartu menuju halamannya", () => {
    const items = buildPerluTindakan({
      transferMenunggu: 1,
      jahitBelumDiterima: 1,
      tagihanSegera: 1,
      sampelMenunggu: 1,
      hitungStokGudang: 1,
      pasarBesok: "Tegalgubug",
    });
    expect(items.map((i) => i.to)).toEqual([
      "/stok/transfer",
      "/produksi/jahit",
      "/produksi/bahan",
      "/produksi/rencana",
      "/stok/hitung",
      "/stok/pasar",
    ]);
    const target = (key: string) => items.find((i) => i.key === key)?.target;
    expect(target("transfer")).toEqual({ page: "/stok/transfer", tab: "pending" });
    expect(target("hitung")).toEqual({ page: "/stok/hitung", tab: "jadwal", open: "gudang" });
  });
});

describe("pasarBesok", () => {
  it("Minggu → besok Senin ke Cideng", () => {
    expect(pasarBesok(new Date(2026, 11, 20))).toBe("Cideng");
  });

  it("Kamis → besok Jumat ke Tegalgubug", () => {
    expect(pasarBesok(new Date(2026, 11, 24))).toBe("Tegalgubug");
  });

  it("Senin → besok Selasa tidak ke pasar", () => {
    expect(pasarBesok(new Date(2026, 11, 21))).toBeNull();
  });
});

describe("addDays", () => {
  it("melewati pergantian bulan dan tidak mengubah tanggal asal", () => {
    const d = new Date(2026, 11, 31);
    expect(addDays(d, 1).getDate()).toBe(1);
    expect(addDays(d, 1).getMonth()).toBe(0);
    expect(d.getDate()).toBe(31);
  });
});

describe("sumStokPerLokasi", () => {
  it("menjumlah per lokasi dan mengabaikan angka minus", () => {
    expect(
      sumStokPerLokasi([
        { gudang: 5, cideng: 2, tegalgubug: 0 },
        { gudang: 3, cideng: -1, tegalgubug: null },
      ]),
    ).toEqual({ gudang: 8, cideng: 2, tegalgubug: 0 });
  });
});

describe("fmtRupiah", () => {
  it("memakai titik ribuan", () => {
    expect(fmtRupiah(1250000)).toBe("Rp 1.250.000");
  });
});
