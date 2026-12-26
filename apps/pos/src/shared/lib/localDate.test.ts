import { describe, expect, it } from "vitest";
import { localDateStr } from "./localDate";

describe("localDateStr", () => {
  it("memakai tanggal jam lokal, bukan UTC", () => {
    expect(localDateStr(new Date(2026, 11, 25, 6, 30))).toBe("2026-12-25");
  });

  it("menambah nol di depan bulan dan tanggal", () => {
    expect(localDateStr(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
