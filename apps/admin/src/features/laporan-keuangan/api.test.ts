import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchSalesRange } from "./api";

beforeEach(() => vi.mocked(invokeEdgeFunction).mockReset());

describe("fetchSalesRange", () => {
  it("minta penjualan periode lewat admin-laporan", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue([{ id: "1" }, { id: "2" }]);
    expect(await fetchSalesRange("2026-07-01", "2026-07-31")).toHaveLength(2);
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "keuangan-sales", {
      from: "2026-07-01",
      to: "2026-07-31",
    });
  });

  it("lempar error dari server", async () => {
    vi.mocked(invokeEdgeFunction).mockRejectedValueOnce(new Error("boom"));
    await expect(fetchSalesRange("a", "b")).rejects.toThrow("boom");
  });
});
