import { describe, expect, it } from "vitest";
import { parseApp, toLatest } from "./latest.ts";

describe("parseApp", () => {
  it("accepts the five apps", () => {
    expect(parseApp({ app: "pos" })).toBe("pos");
  });

  it("rejects anything else", () => {
    expect(() => parseApp({ app: "lain" })).toThrow("App tidak dikenal");
    expect(() => parseApp(null)).toThrow();
  });
});

describe("toLatest", () => {
  it("returns the stored version", () => {
    expect(toLatest([{ version: "abc1234", built_at: "2026-12-25T07:00:00Z" }])).toEqual({
      version: "abc1234",
      built_at: "2026-12-25T07:00:00Z",
    });
  });

  it("returns null when nothing has been read yet", () => {
    expect(toLatest([{ version: null, built_at: null }])).toBeNull();
    expect(toLatest([])).toBeNull();
    expect(toLatest(null)).toBeNull();
  });
});
