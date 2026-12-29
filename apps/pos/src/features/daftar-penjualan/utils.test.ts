import { describe, expect, it } from "vitest";
import {
  groupByDay,
  pickedReasons,
  saleCodes,
  salePcs,
  salesSummary,
  saleTanggal,
  searchSales,
  toggleReason,
  widerPeriod,
} from "./utils";

const sale = (over = {}) => ({ type: "sale", total: 100000, items: [{ qty: 2 }], ...over });

describe("salePcs", () => {
  it("adds up the pieces", () => {
    expect(salePcs({ items: [{ qty: 2 } as never, { qty: 3 } as never] })).toBe(5);
  });

  it("is 0 without items", () => {
    expect(salePcs({})).toBe(0);
  });
});

describe("salesSummary", () => {
  it("counts sales, pieces and omset without returns", () => {
    expect(
      salesSummary([
        sale() as never,
        sale({ total: 50000, items: [{ qty: 1 }] }) as never,
        sale({ type: "retur" }) as never,
      ]),
    ).toEqual({ count: 2, pcs: 3, omset: 150000, pending: 0 });
  });

  it("counts sales that are not sent yet", () => {
    expect(salesSummary([sale({ status: "pending" }) as never, sale() as never]).pending).toBe(1);
  });
});

describe("saleTanggal", () => {
  it("shows the local day, not shifted by time zone", () => {
    expect(saleTanggal("2026-08-01")).toBe(
      new Date(2026, 7, 1).toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    );
    expect(saleTanggal("2026-08-01")).toMatch(/1 Agu 2026/);
  });

  it("shows a dash without a date", () => {
    expect(saleTanggal(null)).toBe("—");
  });
});

describe("saleCodes and searchSales", () => {
  const a = sale({ buyer_name: "BUDI", items: [{ kode: "D-01" }, { kode: "D-01" }] }) as never;
  const b = sale({ buyer_name: null, items: [{ kode: "D-02" }] }) as never;

  it("lists each code once", () => {
    expect(saleCodes(a)).toEqual(["D-01"]);
    expect(saleCodes({})).toEqual([]);
  });

  it("matches buyer or code, and keeps everything without a search", () => {
    expect(searchSales([a, b], " budi ")).toEqual([a]);
    expect(searchSales([a, b], "d-02")).toEqual([b]);
    expect(searchSales([a, b], " ")).toEqual([a, b]);
  });
});

describe("groupByDay", () => {
  it("keeps the order of days and sales", () => {
    const list = [
      { id: 1, date: "2026-12-29" },
      { id: 2, date: "2026-12-28" },
      { id: 3, date: "2026-12-29" },
    ];
    const days = groupByDay(list as never);
    expect(days.map((d) => [d.date, d.sales.map((s) => s.id)])).toEqual([
      ["2026-12-29", [1, 3]],
      ["2026-12-28", [2]],
    ]);
  });
});

describe("widerPeriod", () => {
  const today = new Date(2026, 11, 29);
  const day = { preset: "hari-ini", from: "2026-12-29", to: "2026-12-29" } as const;

  it("goes from today to 7 days to this month, then stops", () => {
    const week = widerPeriod(day, today)!;
    expect(week).toEqual({
      period: { preset: "7-hari", from: "2026-12-23", to: "2026-12-29" },
      label: "7 hari",
    });
    const month = widerPeriod(week.period, today)!;
    expect(month.period.from).toBe("2026-12-01");
    expect(widerPeriod(month.period, today)).toBeNull();
  });

  it("never offers a shorter period early in the month", () => {
    const early = new Date(2026, 11, 2);
    const week = { preset: "7-hari", from: "2026-11-26", to: "2026-12-02" } as const;
    expect(widerPeriod(week, early)).toBeNull();
  });

  it("leaves a chosen date alone", () => {
    expect(widerPeriod({ ...day, preset: "pilih" }, today)).toBeNull();
  });
});

describe("edit reasons", () => {
  it("adds and removes a reason, and keeps typed text", () => {
    expect(toggleReason("", "Salah harga")).toBe("Salah harga");
    expect(toggleReason("dobel ketik", "Salah harga")).toBe("dobel ketik, Salah harga");
    expect(toggleReason("dobel ketik, Salah harga", "Salah harga")).toBe("dobel ketik");
  });

  it("knows which reasons are picked", () => {
    expect(pickedReasons("Ganti barang, dobel ketik")).toEqual(["Ganti barang"]);
  });
});
