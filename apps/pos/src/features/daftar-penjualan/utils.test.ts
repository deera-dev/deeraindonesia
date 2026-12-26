import { describe, expect, it } from "vitest";
import { salePcs, salesSummary, saleTanggal } from "./utils";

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
