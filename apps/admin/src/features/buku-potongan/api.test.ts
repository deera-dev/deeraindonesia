import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a: any[]) => (invoke as any)(...a),
}));

const rejects = vi.fn();
vi.mock("../produk/api", () => ({ fetchRejects: () => rejects() }));

const { fetchBukuPotonganData, upsertExpectedStok } = await import("./api");

beforeEach(() => {
  invoke.mockReset();
  rejects.mockResolvedValue({});
});

describe("fetchBukuPotonganData", () => {
  it("mengambil data buku potongan dari admin-stok", async () => {
    const data = {
      stokRows: [{ kode: "D-01" }],
      expectedRows: [],
      soldMap: {},
      dikirimMap: {},
      tableError: false,
    };
    invoke.mockResolvedValueOnce(data);
    const rejectMap = { "D-01": { Midi: { HITAM: 2 } } };
    rejects.mockResolvedValue(rejectMap);

    await expect(fetchBukuPotonganData()).resolves.toEqual({ ...data, rejectMap });
    expect(invoke).toHaveBeenCalledWith("admin-stok", "buku-potongan");
  });

  it("meneruskan error dari server", async () => {
    invoke.mockRejectedValueOnce(new Error("gagal"));
    await expect(fetchBukuPotonganData()).rejects.toThrow("gagal");
  });
});

describe("upsertExpectedStok", () => {
  it("mengirim baris ke admin-stok dan mengembalikan hasilnya", async () => {
    const rows = [{ kode: "D-01", size: "Midi", warna: "_", expected_qty: 10 }];
    const saved = [{ ...rows[0], updated_at: "2026-12-26T00:00:00Z" }];
    invoke.mockResolvedValueOnce(saved);

    await expect(upsertExpectedStok(rows)).resolves.toBe(saved);
    expect(invoke).toHaveBeenCalledWith("admin-stok", "save-expected", { rows });
  });

  it("melempar error saat simpan gagal", async () => {
    invoke.mockRejectedValueOnce(new Error("upsert fail"));
    await expect(
      upsertExpectedStok([{ kode: "X", size: "Midi", warna: "_", expected_qty: 0 }]),
    ).rejects.toThrow("upsert fail");
  });
});
