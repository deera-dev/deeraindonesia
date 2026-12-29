import { describe, expect, it } from "vitest";
import { potonganGajianTanggal } from "./utils";

describe("potonganGajianTanggal", () => {
  it("returns the gajian date for a deduction written by gajian", () => {
    expect(potonganGajianTanggal("Potongan gajian 2026-12-19")).toBe("2026-12-19");
  });

  it("returns null for a manual payment note", () => {
    expect(potonganGajianTanggal("Bayar tunai")).toBeNull();
    expect(potonganGajianTanggal(null)).toBeNull();
    expect(potonganGajianTanggal(undefined)).toBeNull();
  });
});
