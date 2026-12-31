import { describe, expect, it } from "vitest";
import { bucketName, isUnfinished, rangeBefore, rangeText, weekName } from "./periods";
import { estimateRange, fillBuckets, isRightAfter } from "./trendRows";
import { countWithoutCost, soldWithoutCost } from "./unknownCost";

describe("rangeBefore", () => {
  it("jumlah harinya sama, tepat sebelumnya", () => {
    expect(rangeBefore({ fromDate: "2026-12-01", toDate: "2026-12-30" })).toEqual({
      fromDate: "2026-11-01",
      toDate: "2026-11-30",
    });
    expect(rangeBefore({ fromDate: "2026-01-01", toDate: "2026-12-31" })).toBeNull();
    expect(rangeBefore({ fromDate: "", toDate: "" })).toBeNull();
  });
});

describe("nama minggu dan bulan", () => {
  it("tanggalnya kebaca, juga pas ganti bulan dan tahun", () => {
    expect(rangeText({ fromDate: "2026-12-07", toDate: "2026-12-13" })).toBe("7–13 Des");
    expect(bucketName("2026-12-28", "week").title).toBe("28 Des–3 Jan");
    expect(bucketName("2026-12-01T00:00:00", "month")).toEqual({
      tick: "Des",
      under: "2026",
      title: "Desember 2026",
    });
    expect(isRightAfter("2026-12-28", "2027-01-04", "week")).toBe(true);
  });

  it("minggu lalu, ini, depan, atau tanggalnya", () => {
    const today = "2026-12-30";
    expect(weekName("2026-12-21", today)).toBe("Minggu lalu");
    expect(weekName("2026-12-28", today)).toBe("Minggu ini");
    expect(weekName("2027-01-04", today)).toBe("Minggu depan");
    expect(weekName("2026-12-07", today)).toBe("Minggu 7–13 Des");
  });

  it("minggu yang kepotong atau masih jalan belum penuh", () => {
    const range = { fromDate: "2026-12-02", toDate: "2026-12-30" };
    const check = (periode: string) => isUnfinished(periode, "week", range, "2026-12-30");
    expect(check("2026-11-30")).toBe(true);
    expect(check("2026-12-07")).toBe(false);
    expect(check("2026-12-28")).toBe(true);
    expect(isUnfinished("2026-12-30", "day", range, "2026-12-30")).toBe(false);
  });
});

describe("fillBuckets", () => {
  it("minggu kosong balik jadi nol, hari tanpa pasar nggak", () => {
    const rows = [
      { periode: "2026-12-07", revenue: 5, profit: 1, qty: 1 },
      { periode: "2026-12-21", revenue: 5, profit: 1, qty: 1 },
    ];
    expect(fillBuckets(rows, "week").map((b) => b.revenue)).toEqual([5, 0, 5]);
    expect(fillBuckets(rows, "day")).toHaveLength(2);
  });
});

it("perkiraan: null kalau belum ada satu cara pun yang bisa", () => {
  const history = [{ periode: "2026-12-07", value: 1 }];
  expect(estimateRange({ history, ma: 3, wma: 1, es: 2 })).toEqual({ low: 1, high: 3 });
  expect(estimateRange({ history, ma: null, wma: null, es: null })).toBeNull();
});

it("barang laku yang HPP-nya kosong dihitung per pcs, retur ngurangin", () => {
  const item = { kode: "D-1", size: "M", harga: 100, qty: 2, warna: [] };
  const sale = (type: string, hpp: number | null, qty: number) => ({
    date: "2026-12-10",
    location: "cideng",
    type,
    items: [{ ...item, hpp, warna: [{ nama: "Hitam", qty }] }],
  });
  const rows = soldWithoutCost({
    sales: [sale("jual", 0, 3), sale("jual", 50, 9), sale("retur", null, 1)],
  } as never);
  const range = { fromDate: "2026-12-01", toDate: "2026-12-31" };
  expect(countWithoutCost(rows, range)).toBe(2);
  expect(countWithoutCost(rows, { ...range, kode: "D-1", location: "cideng" })).toBe(2);
  expect(countWithoutCost(rows, { ...range, location: "tegalgubug" })).toBe(0);
  expect(countWithoutCost(rows, { ...range, toDate: "2026-12-09" })).toBe(0);
});
