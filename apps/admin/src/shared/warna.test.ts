import { describe, expect, it } from "vitest";
import { warnaName } from "./warna";

describe("warnaName", () => {
  it("writes stored colors the way people read them", () => {
    expect(warnaName("DUSTY PINK")).toBe("Dusty Pink");
    expect(warnaName("ABU-ABU")).toBe("Abu-Abu");
  });

  it("names stock without a color", () => {
    expect(warnaName("_")).toBe("Belum ada warna");
    expect(warnaName(null)).toBe("Belum ada warna");
  });
});
