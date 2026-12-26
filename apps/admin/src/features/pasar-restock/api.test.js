import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a) => invoke(...a),
}));

import { fetchPasarRestock } from "./api";

beforeEach(() => invoke.mockReset());

describe("fetchPasarRestock", () => {
  it("meminta data ke admin-stok dengan pasar tujuan & target", async () => {
    invoke.mockResolvedValue({ restock: [{ kode: "D-01" }], tidak_bergerak: [] });
    await expect(fetchPasarRestock("cideng", 2)).resolves.toEqual({
      restock: [{ kode: "D-01" }],
      tidak_bergerak: [],
    });
    expect(invoke).toHaveBeenCalledWith("admin-stok", "pasar-restock", {
      market: "cideng",
      target: 2,
    });
  });
  it("tanpa market -> kosong tanpa memanggil server", async () => {
    await expect(fetchPasarRestock(null, 2)).resolves.toEqual({ restock: [], tidak_bergerak: [] });
    expect(invoke).not.toHaveBeenCalled();
  });
  it("melempar error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("x"));
    await expect(fetchPasarRestock("cideng", 3)).rejects.toThrow("x");
  });
});
