import { describe, expect, it } from "vitest";
import { DEFAULT_FINANCE_CONFIG } from "../../../apps/finance/src/features/pengaturan/utils";
import { FINANCE_CONFIG_KEYS, parseSaveInput, toConfigRows } from "./config.ts";

describe("FINANCE_CONFIG_KEYS", () => {
  it("matches the keys the Finance app knows", () => {
    expect([...FINANCE_CONFIG_KEYS].sort()).toEqual(Object.keys(DEFAULT_FINANCE_CONFIG).sort());
  });
});

describe("parseSaveInput", () => {
  it("accepts a known key with a whole number", () => {
    expect(parseSaveInput({ key: "tarif_pola", nilai: 55000 })).toEqual({
      key: "tarif_pola",
      nilai: 55000,
    });
  });

  it("accepts zero", () => {
    expect(parseSaveInput({ key: "tarif_qc", nilai: 0 }).nilai).toBe(0);
  });

  it("drops extra fields", () => {
    expect(parseSaveInput({ key: "tarif_logo", nilai: 1, label: "x" })).toEqual({
      key: "tarif_logo",
      nilai: 1,
    });
  });

  it("rejects an unknown key", () => {
    expect(() => parseSaveInput({ key: "gaji_bos", nilai: 1 })).toThrow(
      "Jenis tarif tidak dikenal.",
    );
  });

  it("rejects a missing input", () => {
    expect(() => parseSaveInput(undefined)).toThrow("Jenis tarif tidak dikenal.");
  });

  it("rejects a non-number value", () => {
    expect(() => parseSaveInput({ key: "tarif_pola", nilai: "5000" })).toThrow(
      "Tarif harus angka bulat.",
    );
  });

  it("rejects a decimal value", () => {
    expect(() => parseSaveInput({ key: "tarif_pola", nilai: 10.5 })).toThrow(
      "Tarif harus angka bulat.",
    );
  });

  it("rejects NaN", () => {
    expect(() => parseSaveInput({ key: "tarif_pola", nilai: Number.NaN })).toThrow(
      "Tarif harus angka bulat.",
    );
  });

  it("rejects a negative value", () => {
    expect(() => parseSaveInput({ key: "tarif_pola", nilai: -1 })).toThrow(
      "Tarif tidak boleh kurang dari 0.",
    );
  });

  it("accepts every known key", () => {
    for (const key of FINANCE_CONFIG_KEYS) {
      expect(parseSaveInput({ key, nilai: 1 }).key).toBe(key);
    }
  });
});

describe("toConfigRows", () => {
  it("keeps known rows with numeric values", () => {
    expect(
      toConfigRows([
        { key: "tarif_pola", nilai: 50000, label: "Pola" },
        { key: "tarif_qc", nilai: 500 },
      ]),
    ).toEqual([
      { key: "tarif_pola", nilai: 50000 },
      { key: "tarif_qc", nilai: 500 },
    ]);
  });

  it("drops unknown keys and bad values", () => {
    expect(
      toConfigRows([{ key: "lain", nilai: 1 }, { key: "tarif_pola", nilai: "1" }, null]),
    ).toEqual([]);
  });

  it("returns an empty list when data is not an array", () => {
    expect(toConfigRows(null)).toEqual([]);
  });
});
