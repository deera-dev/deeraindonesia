import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

vi.mock("./utils", () => ({
  DEFAULT_FINANCE_CONFIG: {
    tarif_pola: 10000,
    tarif_sampel: 5000,
  },
}));

import { invokeAction } from "../../shared/lib/edgeFunction";
import { fetchFinanceConfig, saveFinanceConfigValue } from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchFinanceConfig", () => {
  it("merges rows from finance-config into DEFAULT_FINANCE_CONFIG", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ key: "tarif_pola", nilai: 12000 }]);
    const config = await fetchFinanceConfig();
    expect(config.tarif_pola).toBe(12000);
    expect(config.tarif_sampel).toBe(5000);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-config",
      "list",
      {},
      "Tarif gaji belum bisa dimuat.",
    );
  });
  it("returns defaults when no rows come back", async () => {
    vi.mocked(invokeAction).mockResolvedValue(null);
    const config = await fetchFinanceConfig();
    expect(config.tarif_pola).toBe(10000);
  });
  it("ignores unknown keys", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ key: "unknown_key", nilai: 99 }]);
    const config = await fetchFinanceConfig();
    expect((config as any).unknown_key).toBeUndefined();
  });
  it("throws instead of using defaults when the read fails", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Tarif gaji belum bisa dimuat."));
    await expect(fetchFinanceConfig()).rejects.toThrow("Tarif gaji belum bisa dimuat.");
  });
});

describe("saveFinanceConfigValue", () => {
  it("sends save with key and nilai", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await saveFinanceConfigValue("tarif_pola", 15000);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-config",
      "save",
      { key: "tarif_pola", nilai: 15000 },
      "Tarif belum tersimpan.",
    );
  });
  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Tarif harus angka bulat."));
    await expect(saveFinanceConfigValue("tarif_pola", 1.5)).rejects.toThrow(
      "Tarif harus angka bulat.",
    );
  });
});
