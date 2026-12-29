import { describe, expect, it } from "vitest";
import { fmtDate } from "./utils";

describe("fmtDate", () => {
  it("formats a date string as long Indonesian date", () => {
    expect(fmtDate("2026-08-07")).toBe("07 Agustus 2026");
  });

  it("returns '-' for null/undefined", () => {
    expect(fmtDate(null)).toBe("-");
    expect(fmtDate(undefined)).toBe("-");
  });
});
