import { describe, expect, it } from "vitest";
import {
  type BackgroundPreset,
  composeBackground,
  composeImprovised,
  pickBestPreset,
} from "./background.ts";

function preset(id: string, extra: Partial<BackgroundPreset> = {}): BackgroundPreset {
  return {
    id,
    name: id,
    prompt_fragment: `fragment ${id}`,
    mood_tags: [],
    warna_affinity: [],
    cocok_untuk_kategori: [],
    last_used_at: null,
    use_count: 0,
    reference_image_url: null,
    ...extra,
  };
}

const NOW = Date.parse("2026-12-19T00:00:00Z");

describe("composeImprovised", () => {
  it("joins a setting, material and mood", () => {
    expect(composeImprovised(() => 0)).toBe(
      "lounge butik mewah dengan lantai marmer dengan urat emas, pencahayaan golden hour yang hangat",
    );
  });
});

describe("pickBestPreset", () => {
  it("prefers a preset that matches the color", () => {
    const best = pickBestPreset(
      [preset("a"), preset("b", { warna_affinity: ["HITAM"] })],
      "HITAM",
      undefined,
      NOW,
    );
    expect(best?.id).toBe("b");
  });

  it("avoids a preset used in the last 24 hours", () => {
    const recent = new Date(NOW - 2 * 36e5).toISOString();
    const best = pickBestPreset(
      [preset("a", { last_used_at: recent }), preset("b")],
      undefined,
      undefined,
      NOW,
    );
    expect(best?.id).toBe("b");
  });

  it("breaks ties by the lowest use count", () => {
    expect(
      pickBestPreset(
        [preset("a", { use_count: 5 }), preset("b", { use_count: 1 })],
        undefined,
        undefined,
        NOW,
      )?.id,
    ).toBe("b");
  });

  it("returns null without presets", () => {
    expect(pickBestPreset([], undefined, undefined, NOW)).toBeNull();
  });
});

describe("composeBackground", () => {
  const presets = [preset("a", { reference_image_url: "https://x/logo.png" }), preset("b")];

  it("uses a forced preset with its reference image", () => {
    expect(composeBackground({ mode: "auto", presets, forcedPresetId: "a", now: NOW })).toEqual({
      source: "preset",
      presetId: "a",
      description: "fragment a",
      referenceImageUrl: "https://x/logo.png",
    });
  });

  it("improvises when asked", () => {
    expect(
      composeBackground({ mode: "ai_improvised", presets, random: () => 0, now: NOW }).source,
    ).toBe("ai_improvised");
  });

  it("falls back to improvising when preset mode has no presets", () => {
    expect(
      composeBackground({ mode: "preset", presets: [], random: () => 0, now: NOW }).source,
    ).toBe("ai_improvised");
  });

  it("auto mode picks a preset 60% of the time", () => {
    expect(composeBackground({ mode: "auto", presets, random: () => 0.1, now: NOW }).source).toBe(
      "preset",
    );
    expect(composeBackground({ mode: "auto", presets, random: () => 0.9, now: NOW }).source).toBe(
      "ai_improvised",
    );
  });
});
