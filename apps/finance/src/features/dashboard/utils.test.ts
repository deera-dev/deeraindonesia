import { describe, expect, it } from "vitest";
import { buildPerluTindakan, gajianSebelum } from "./utils";

const SABTU = "2026-07-04";

describe("buildPerluTindakan", () => {
  it("leaves this week to its own card", () => {
    expect(buildPerluTindakan([], SABTU, 100000)).toEqual([]);
  });

  it("lists every older gajian that is not locked yet", () => {
    const items = buildPerluTindakan(
      [
        { id: "g1", tanggal_sabtu: SABTU, status: "draft" },
        { id: "g2", tanggal_sabtu: "2026-06-27", status: "final" },
        { id: "g3", tanggal_sabtu: "2026-06-20", status: "draft" },
      ],
      SABTU,
      100000,
    );
    expect(items.map((i) => i.key)).toEqual(["draft-g3"]);
  });

  it("warns when petty cash is empty or below zero", () => {
    const list = [{ id: "g1", tanggal_sabtu: SABTU, status: "final" }];
    expect(buildPerluTindakan(list, SABTU, 0)).toEqual([
      { key: "pettycash", kind: "pettycash-habis", saldo: 0 },
    ]);
    expect((buildPerluTindakan(list, SABTU, -5000)[0] as any).saldo).toBe(-5000);
    expect(buildPerluTindakan(list, SABTU, 1)).toEqual([]);
  });
});

describe("gajianSebelum", () => {
  it("returns the latest gajian before this saturday", () => {
    const list = [
      { id: "g1", tanggal_sabtu: SABTU },
      { id: "g3", tanggal_sabtu: "2026-06-20" },
      { id: "g2", tanggal_sabtu: "2026-06-27" },
    ];
    expect(gajianSebelum(list as never, SABTU)!.id).toBe("g2");
  });

  it("returns null when there is none", () => {
    expect(gajianSebelum([{ id: "g1", tanggal_sabtu: SABTU } as never], SABTU)).toBeNull();
  });
});
