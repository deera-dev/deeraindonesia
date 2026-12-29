import { describe, expect, it } from "vitest";
import config from "../tailwind.config.js";

describe("Admin Tailwind config", () => {
  it("uses Aurum colours and no longer defines the old skin colours", () => {
    const { colors } = config.theme.extend;
    expect((colors as any).skin).toBeUndefined();
    for (const key of ["bg", "surface", "border", "text", "text-muted", "accent", "danger"]) {
      expect(colors.aurum[key]).toBeTruthy();
    }
  });
});
