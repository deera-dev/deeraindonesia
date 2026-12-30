import { describe, expect, it } from "vitest";
import { byUse, matchWords } from "./suggest";

describe("byUse", () => {
  it("puts the most used first and keeps the order of equal counts", () => {
    expect(byUse(["B", "A", null, " A ", "", "C"])).toEqual(["A", "B", "C"]);
  });
});

describe("matchWords", () => {
  const words = ["D-140-OSK", "D-137-ZUR", "MARUN", "HIJAU ARMY", "ARMY", null];

  it("offers the first words while nothing is typed, or once a word is complete", () => {
    expect(matchWords(words, "", 2)).toEqual(["D-140-OSK", "D-137-ZUR"]);
    expect(matchWords(words, "d-140-osk", 2)).toEqual(["D-137-ZUR", "MARUN"]);
  });

  it("matches any part of a code, words that start with it first", () => {
    expect(matchWords(words, "137")).toEqual(["D-137-ZUR"]);
    expect(matchWords(words, "ar")).toEqual(["HIJAU ARMY", "ARMY", "MARUN"]);
    expect(matchWords(words, "xyz")).toEqual([]);
  });

  it("shows a word once, however it is written", () => {
    expect(matchWords(["Navy", "NAVY ", "navy"], "na")).toEqual(["Navy"]);
  });
});
