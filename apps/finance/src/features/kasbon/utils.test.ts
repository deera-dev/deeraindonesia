import { describe, expect, it } from "vitest";
import { catatanPendek, potonganGajianTanggal } from "./utils";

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

describe("catatanPendek", () => {
  it("offers the notes used most, without the ones gajian writes and the long ones", () => {
    const notes = [
      "Transfer",
      "Tunai",
      "Tunai",
      null,
      "Potongan gajian 2026-12-19",
      "x".repeat(41),
    ];
    expect(catatanPendek(notes)).toEqual(["Tunai", "Transfer"]);
  });
});
