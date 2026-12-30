import { describe, expect, it } from "vitest";
import { navy, source, target } from "./testData";
import {
  colorsWithoutPhoto,
  mainKey,
  matchByName,
  photoCount,
  pickList,
  printState,
  sizeText,
  withPick,
} from "./utils";

const three = { ...source, colors: [...source.colors, navy] };

describe("matchByName", () => {
  it("matches the same name in any case and leaves the rest open", () => {
    expect(matchByName(three, target)).toEqual({
      main: "HITAM",
      "seri:MARUN": "MARUN",
      "seri:NAVY": null,
    });
  });

  it("never matches a colour that isn't sure", () => {
    const unsure = { ...source, colors: [{ ...navy, warna: null }] };
    expect(matchByName(unsure, target)).toEqual({ "seri:NAVY": null });
  });
});

describe("picks", () => {
  const picks = matchByName(three, target);

  it("takes a colour away from the photo that had it", () => {
    const next = withPick(picks, "seri:NAVY", "MARUN");
    expect(next).toEqual({ main: "HITAM", "seri:MARUN": null, "seri:NAVY": "MARUN" });
    expect(pickList(next)).toEqual([
      { key: "main", warna: "HITAM" },
      { key: "seri:NAVY", warna: "MARUN" },
    ]);
    expect(withPick(next, "main", null).main).toBeNull();
  });

  it("names the main photo by the target's colour order when the old main is out", () => {
    expect(mainKey(three, target, picks)).toBe("main");
    expect(mainKey(three, target, withPick(picks, "main", null))).toBe("seri:MARUN");
    expect(mainKey(three, target, {})).toBeNull();
  });

  it("counts photos and names the colours that miss one", () => {
    expect(photoCount(three, target, picks)).toBe(4);
    expect(photoCount(three, { ...target, warna: [] }, {})).toBe(2);
    expect(colorsWithoutPhoto(target, withPick(picks, "main", null))).toEqual(["HITAM"]);
  });
});

describe("printState", () => {
  const collage = source.prints[0] as (typeof source.prints)[number];
  const lineup = { ...collage, kind: "lineup" as const, warna: ["HITAM", "MARUN"] };

  it("asks about a collage only when a colour is left out", () => {
    expect(printState(collage, source, target, matchByName(source, target))).toBe("ok");
    expect(printState(collage, three, target, matchByName(three, target))).toBe("check");
  });

  it("drops a lineup that names a colour the code doesn't have", () => {
    const picks = matchByName(three, target);
    expect(printState(lineup, three, target, picks)).toBe("ok");
    expect(printState({ ...lineup, warna: ["HITAM", "NAVY"] }, three, target, picks)).toBe("no");
    expect(printState({ ...lineup, warna: ["ABU"] }, three, target, picks)).toBe("no");
    expect(printState({ ...lineup, warna: [] }, three, target, picks)).toBe("no");
  });
});

it("writes sizes the way the collage does", () => {
  expect(sizeText(["Midi", "Midi Jumbo"])).toBe("Midi · Midi Jumbo");
});
