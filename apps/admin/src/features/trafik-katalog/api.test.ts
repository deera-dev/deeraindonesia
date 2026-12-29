import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/edgeFunction", () => ({ invokeEdgeFunction: vi.fn() }));

import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchVisitStats } from "./api";

beforeEach(() => vi.mocked(invokeEdgeFunction).mockReset());

describe("fetchVisitStats", () => {
  it("minta statistik kunjungan dengan rentang tanggal", async () => {
    vi.mocked(invokeEdgeFunction).mockResolvedValue({ sessions: 3 });
    expect(await fetchVisitStats("2026-10-14", "2026-10-20")).toEqual({ sessions: 3 });
    expect(invokeEdgeFunction).toHaveBeenCalledWith("admin-laporan", "visit-stats", {
      start: "2026-10-14",
      end: "2026-10-20",
    });
  });
  it("melempar error", async () => {
    vi.mocked(invokeEdgeFunction).mockRejectedValueOnce(new Error("x"));
    await expect(fetchVisitStats("2026-10-14", "2026-10-20")).rejects.toThrow("x");
  });
});
