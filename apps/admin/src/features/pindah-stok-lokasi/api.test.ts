import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a) => invoke(...a),
}));

const { moveStokLokasi } = await import("./api");

beforeEach(() => {
  invoke.mockReset();
});

describe("moveStokLokasi", () => {
  it("meminta admin-stok memindahkan stok dengan lokasi asal & tujuan", async () => {
    invoke.mockResolvedValueOnce({ success: true, total_pcs: 10 });

    const result = await moveStokLokasi({ fromLocation: "cideng", toLocation: "gudang" });

    expect(invoke).toHaveBeenCalledWith("admin-stok", "move-lokasi", {
      fromLocation: "cideng",
      toLocation: "gudang",
    });
    expect(result).toEqual({ success: true, total_pcs: 10 });
  });

  it("menolak lokasi asal tidak valid tanpa memanggil server", async () => {
    await expect(
      moveStokLokasi({ fromLocation: "reseller-budi", toLocation: "gudang" }),
    ).rejects.toThrow("Lokasi tidak valid.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("menolak lokasi tujuan tidak valid tanpa memanggil server", async () => {
    await expect(
      moveStokLokasi({ fromLocation: "gudang", toLocation: "reseller-budi" }),
    ).rejects.toThrow("Lokasi tidak valid.");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("menolak lokasi asal dan tujuan sama tanpa memanggil server", async () => {
    await expect(moveStokLokasi({ fromLocation: "gudang", toLocation: "gudang" })).rejects.toThrow(
      "Lokasi asal dan tujuan tidak boleh sama.",
    );
    expect(invoke).not.toHaveBeenCalled();
  });

  it("server gagal -> error diteruskan", async () => {
    invoke.mockRejectedValueOnce(new Error("db down"));

    await expect(moveStokLokasi({ fromLocation: "cideng", toLocation: "gudang" })).rejects.toThrow(
      "db down",
    );
  });
});
