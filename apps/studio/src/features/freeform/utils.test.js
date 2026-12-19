import { describe, expect, it } from "vitest";
import { formatRp, isFinished, readyReferences } from "./utils";

describe("freeform utils", () => {
  it("knows when a generation is finished", () => {
    expect(isFinished("processing")).toBe(false);
    expect(isFinished(undefined)).toBe(false);
    expect(isFinished("completed")).toBe(true);
    expect(isFinished("failed")).toBe(true);
  });

  it("formats rupiah", () => {
    expect(formatRp(2685)).toBe("Rp 2.685");
  });

  it("keeps only uploaded references", () => {
    expect(readyReferences([null, "https://a", null])).toEqual(["https://a"]);
  });
});
