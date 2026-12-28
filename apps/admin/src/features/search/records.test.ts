import { describe, expect, it } from "vitest";
import { router } from "../../router";
import { groupRecords } from "./records";

const record = (kind: string, over = {}) => ({
  kind,
  id: "x1",
  title: "D-007-PRS",
  detail: null,
  status: null,
  date: null,
  ...over,
});
const KINDS = [
  "customer",
  "lead",
  "shop",
  "trip",
  "transfer",
  "shipment",
  "batch",
  "plan",
  "sewing",
  "cmt",
  "cmtFabric",
  "cmtFinished",
  "fabric",
  "borrowedFabric",
  "cost",
  "campaign",
];

describe("groupRecords", () => {
  it("gives every kind a label and a page that exists", () => {
    const groups = groupRecords(KINDS.map((k) => record(k)));
    expect(groups.map((g) => g.key)).toEqual(KINDS);
    const known = Object.keys(router.routesByPath);
    for (const group of groups) {
      expect(group.label).not.toBe("");
      expect(known).toContain(group.items[0]!.target?.page);
    }
  });

  it("leaves out kinds it does not know", () => {
    expect(groupRecords([record("new-kind")])).toEqual([]);
  });

  it("opens a transfer on its own local day and status", () => {
    const localMorning = new Date(2026, 11, 22, 0, 30).toISOString();
    const [group] = groupRecords([record("transfer", { status: "pending", date: localMorning })]);
    expect(group!.items[0]).toMatchObject({
      badge: "Menunggu",
      detail: "22 Des 2026",
      target: { page: "/stok/transfer", tab: "pending", date: "2026-12-22", open: "x1" },
    });
  });

  it("puts the date after the detail", () => {
    const [group] = groupRecords([
      record("shipment", { detail: "EXP-1 · Dakota", date: "2026-12-08" }),
    ]);
    expect(group!.items[0]!.detail).toBe("EXP-1 · Dakota · 8 Des 2026");
  });
});
