import { describe, expect, it } from "vitest";
import {
  type FinishingStatus,
  finishedPerKode,
  leftOf,
  offersFrom,
  statusOf,
  weeksBefore,
} from "./finishingLeft";

const card = (status: string, logged = false) =>
  ({ id: "c", qty: 10, status, stok_masuk_log: logged ? [{ id: "l" }] : [] }) as never;
const s = (kode: string, cut: number, finished = 0, more: Partial<FinishingStatus> = {}) => ({
  kode,
  cut,
  finished,
  rejected: 0,
  back: false,
  settled: false,
  ...more,
});

describe("what is left to pay", () => {
  it("is production minus the finishing of every week, never below zero", () => {
    expect(leftOf(s("A", 39))).toBe(39);
    expect(leftOf(s("A", 46, 20))).toBe(26);
    expect(leftOf(s("A", 40, 42))).toBe(0);
  });

  it("rejected pcs will never be finished, so they are not left", () => {
    expect(leftOf(s("A", 40, 38, { rejected: 2 }))).toBe(0);
    expect(offersFrom([s("A", 40, 38, { rejected: 2 }), s("B", 40, 30)], [], [])).toEqual([
      { kode: "B", pcs: 10 },
    ]);
  });

  it("the pcs of the entry that is open do not count as paid", () => {
    expect(leftOf(s("A", 46, 46), 20)).toBe(20);
  });

  it("adds up finishing per code over several entries", () => {
    const rows = [
      { items: [{ kode_produk: "A", jumlah: 20 }, { jumlah: 3 }] },
      { items: [{ kode_produk: "A", jumlah: "6" }] },
      { items: null },
    ];
    expect(finishedPerKode(rows as never)).toEqual({ A: 26 });
  });

  it("counts weeks back over a new year", () => {
    expect(weeksBefore("2027-01-02", 12)).toBe("2026-10-10");
  });
});

describe("statusOf", () => {
  const of = (cards: never[], cmt: never[], finished = 0) =>
    statusOf("A", { cards, cmt, cut: 40, finished });

  it("a code nobody scanned yet is still open", () => {
    expect(of([card("todo")], [])).toMatchObject({ back: false, settled: false });
    expect(of([], [])).toMatchObject({ back: false, settled: false });
  });

  it("is settled once all its cards are in stock: the missing pcs were damaged", () => {
    expect(of([card("done", true), card("done", true)], [], 38).settled).toBe(true);
    expect(of([card("done", true), card("todo")], [], 20).settled).toBe(false);
  });

  it("is settled when vendor goods are in stock, and open while some wait", () => {
    expect(of([], [], 38).settled).toBe(true);
    expect(of([], [{ id: "k" } as never], 20)).toMatchObject({ back: true, settled: false });
  });
});

describe("offersFrom", () => {
  it("one list: this week's sewing, then what came back, then the rest", () => {
    const list = [s("NEW", 50), s("BACK", 30, 0, { back: true }), s("SEWN", 46, 20)];
    expect(offersFrom(list, [{ kode: "SEWN", pcs: 12 }], [])).toEqual([
      { kode: "SEWN", pcs: 26 },
      { kode: "BACK", pcs: 30 },
      { kode: "NEW", pcs: 50 },
    ]);
  });

  it("leaves out what is paid, settled or in this week's entry", () => {
    const list = [s("PAID", 40, 40), s("DAMAGED", 40, 38, { settled: true }), s("SAVED", 40, 10)];
    expect(offersFrom(list, [], ["SAVED"])).toEqual([]);
  });

  it("a code without a production record goes by what was sewn", () => {
    expect(offersFrom([s("X", 0)], [{ kode: "X", pcs: 12 }], [])).toEqual([{ kode: "X", pcs: 12 }]);
    expect(offersFrom([s("X", 0)], [], [])).toEqual([]);
  });
});
