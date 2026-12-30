import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NOW, stock } from "./testData";

const fetchSalesRange = vi.fn();
const fetchStok = vi.fn();
vi.mock("../laporan-keuangan/api", () => ({ fetchSalesRange }));
vi.mock("../buku-potongan/api", () => ({
  fetchBukuPotonganData: async () => ({ soldMap: { A: {} }, stokRows: ["row"] }),
}));
vi.mock("@deera/shared/features/stok/api", () => ({ fetchStokByLocation: fetchStok }));
vi.mock("@deera/shared/features/keep/api", () => ({ fetchActiveKeepItems: async () => ["keep"] }));
vi.mock("@deera/shared/features/transfers/api", () => ({
  fetchTransfers: async (status: string) => [status],
}));

const { fetchPackSources } = await import("./api");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  fetchSalesRange.mockResolvedValue(["sale"]);
  fetchStok.mockImplementation(async (loc: string) => stock(loc, { HITAM: 1 }));
});
afterEach(() => vi.useRealTimers());

it("reads three months of sales, all stock, keeps and waiting transfers in one go", async () => {
  await expect(fetchPackSources()).resolves.toEqual({
    sales: ["sale"],
    everSold: { A: {} },
    allStock: ["row"],
    gudang: stock("gudang", { HITAM: 1 }),
    carried: stock("ngorder", { HITAM: 1 }),
    kept: ["keep"],
    pending: ["pending"],
  });
  expect(fetchSalesRange).toHaveBeenCalledWith("2026-10-01", "2026-12-30");
});

it("fails as a whole, so no list is made from half the data", async () => {
  fetchSalesRange.mockRejectedValue(new Error("offline"));
  await expect(fetchPackSources()).rejects.toThrow("offline");
});
