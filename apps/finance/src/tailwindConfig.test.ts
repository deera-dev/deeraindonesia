import { describe, expect, it } from "vitest";
import config from "../tailwind.config.js";

describe("Finance Tailwind config", () => {
  it("uses Aurum colours and no longer defines the old skin colours", () => {
    const { colors } = config.theme.extend;
    expect(colors.skin).toBeUndefined();
    for (const key of ["surface", "border", "text", "text-muted", "accent", "danger"]) {
      expect(colors.aurum[key]).toBeTruthy();
    }
    expect(config.theme.extend.fontFamily.editorial).toBeTruthy();
  });
});
