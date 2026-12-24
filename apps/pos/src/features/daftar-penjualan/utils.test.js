import { describe, expect, it } from "vitest";
import { salePcs, salesSummary } from "./utils";

const sale = (over) => ({ type: "sale", total: 100000, items: [{ qty: 2 }], ...over });

describe("salePcs", () => {
  it("adds up the pieces", () => {
    expect(salePcs({ items: [{ qty: 2 }, { qty: 3 }] })).toBe(5);
  });

  it("is 0 without items", () => {
    expect(salePcs({})).toBe(0);
  });
});

describe("salesSummary", () => {
  it("counts sales, pieces and omset without returns", () => {
    expect(
      salesSummary([sale(), sale({ total: 50000, items: [{ qty: 1 }] }), sale({ type: "retur" })]),
    ).toEqual({ count: 2, pcs: 3, omset: 150000, pending: 0 });
  });

  it("counts sales that are not sent yet", () => {
    expect(salesSummary([sale({ status: "pending" }), sale()]).pending).toBe(1);
  });
});
