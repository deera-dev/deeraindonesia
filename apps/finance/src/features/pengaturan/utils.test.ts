import { describe, expect, it } from "vitest";
import { DEFAULT_FINANCE_CONFIG, FINANCE_CONFIG_META } from "./utils";

describe("DEFAULT_FINANCE_CONFIG", () => {
  it("has tarif_pola and tarif_sampel", () => {
    expect(DEFAULT_FINANCE_CONFIG.tarif_pola).toBeGreaterThan(0);
    expect(DEFAULT_FINANCE_CONFIG.tarif_sampel).toBeGreaterThan(0);
  });
  it("has all finishing tarif keys", () => {
    expect(DEFAULT_FINANCE_CONFIG).toHaveProperty("tarif_gosok");
    expect(DEFAULT_FINANCE_CONFIG).toHaveProperty("tarif_kancing");
    expect(DEFAULT_FINANCE_CONFIG).toHaveProperty("tarif_qc");
  });
  it("has tarif_lubang, default 150", () => {
    expect(DEFAULT_FINANCE_CONFIG.tarif_lubang).toBe(150);
  });
});

describe("FINANCE_CONFIG_META", () => {
  it("is an array with at least 10 items", () => {
    expect(FINANCE_CONFIG_META.length).toBeGreaterThanOrEqual(10);
  });
  it("each item has key, label, group", () => {
    FINANCE_CONFIG_META.forEach((m) => {
      expect(m).toHaveProperty("key");
      expect(m).toHaveProperty("label");
      expect(m).toHaveProperty("group");
    });
  });
  it("includes tarif_lubang di grup Finishing", () => {
    const meta = FINANCE_CONFIG_META.find((m) => m.key === "tarif_lubang");
    expect(meta).toBeDefined();
    expect(meta!.group).toBe("Finishing");
  });
});
