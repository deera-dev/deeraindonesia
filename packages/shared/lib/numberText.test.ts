import { describe, expect, it } from "vitest";
import { caretFor, editNumberText, formatNumberText, parseNumberText } from "./numberText";

describe("formatNumberText", () => {
  it("groups money and leaves counts plain", () => {
    expect(formatNumberText("1250000", "money")).toBe("1.250.000");
    expect(formatNumberText(1250, "integer")).toBe("1250");
    expect(formatNumberText(0, "money")).toBe("0");
    expect(formatNumberText(null, "money")).toBe("");
    expect(formatNumberText("0123", "digits")).toBe("0123");
  });

  it("shows decimals with a comma and drops empty cents from the database", () => {
    expect(formatNumberText("2.5", "decimal")).toBe("2,5");
    expect(formatNumberText("2.", "decimal")).toBe("2,");
    expect(formatNumberText("12500.00", "money")).toBe("12.500");
    expect(formatNumberText("12500.75", "money")).toBe("12.500,75");
  });
});

describe("parseNumberText", () => {
  it("reads back what the field shows", () => {
    expect(parseNumberText("1.250.000", "money")).toBe("1250000");
    expect(parseNumberText("Rp 75.000", "money")).toBe("75000");
    expect(parseNumberText("2,5", "decimal")).toBe("2.5");
    expect(parseNumberText("2.5", "decimal")).toBe("2.5");
    expect(parseNumberText(",5", "decimal")).toBe("0.5");
    expect(parseNumberText("007", "integer")).toBe("7");
    expect(parseNumberText("007", "digits")).toBe("007");
    expect(parseNumberText("-5a", "integer")).toBe("5");
    expect(parseNumberText("", "money")).toBe("");
  });

  it("keeps existing cents when asked", () => {
    expect(parseNumberText("12.500,75", "money", true)).toBe("12500.75");
  });

  it("round-trips every money value it formats", () => {
    for (const n of [0, 5, 999, 1000, 125000, 9999999]) {
      expect(parseNumberText(formatNumberText(n, "money"), "money")).toBe(String(n));
    }
  });
});

describe("editNumberText", () => {
  it("inserts at the caret and replaces a selection", () => {
    expect(editNumberText("125", 1, 1, "9").text).toBe("1925");
    expect(editNumberText("125", 0, 3, "9").text).toBe("9");
  });
  it("deletes a digit, not the separator", () => {
    const { text, digitsRight } = editNumberText("1.500", 2, 2, null);
    expect(parseNumberText(text, "money")).toBe("500");
    expect(digitsRight).toBe(3);
  });
  it("puts the caret back between the same digits", () => {
    expect(caretFor("12.500", 3)).toBe(2);
    expect(caretFor("12.500", 0)).toBe(6);
  });
});
