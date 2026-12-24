import { describe, expect, it } from "vitest";
import config from "../tailwind.config.js";

describe("Finance Tailwind config", () => {
  it("keeps the old skin colors and editorial font that shared components still use", () => {
    const skin = config.theme.extend.colors.skin;
    for (const key of ["card", "bdr", "text", "text2", "text3", "accent", "accent-text"]) {
      expect(skin[key]).toBeTruthy();
    }
    expect(config.theme.extend.fontFamily.editorial).toBeTruthy();
  });
});
