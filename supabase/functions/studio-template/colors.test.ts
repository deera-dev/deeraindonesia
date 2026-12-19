import { describe, expect, it } from "vitest";
import { FALLBACK_HEX, warnaToHex } from "./colors.ts";

describe("warnaToHex", () => {
  it("maps known colour names, ignoring case and spaces", () => {
    expect(warnaToHex(" hitam ")).toBe("#1A1A1A");
    expect(warnaToHex("Dusty Pink")).toBe("#D8A7B1");
  });

  it("matches a name that contains a known colour", () => {
    expect(warnaToHex("NAVY TUA")).toBe("#1A237E");
  });

  it("falls back for unknown or empty names", () => {
    expect(warnaToHex("Xyz")).toBe(FALLBACK_HEX);
    expect(warnaToHex("  ")).toBe(FALLBACK_HEX);
  });
});
