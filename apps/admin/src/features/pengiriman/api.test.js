import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@deera/shared/lib/edgeFunction", () => ({
  invokeEdgeFunction: (...a) => invoke(...a),
}));

const { fetchPengiriman, createPengiriman, updatePengiriman, deletePengiriman } = await import(
  "./api"
);

beforeEach(() => {
  invoke.mockReset();
});

describe("fetchPengiriman", () => {
  it("tanpa filter tanggal -> kirim null", async () => {
    invoke.mockResolvedValueOnce([{ id: "p1" }]);

    const result = await fetchPengiriman();

    expect(invoke).toHaveBeenCalledWith("admin-stok", "pengiriman-list", {
      dateFrom: null,
      dateTo: null,
    });
    expect(result).toEqual([{ id: "p1" }]);
  });

  it("rentang tanggal ikut dikirim", async () => {
    invoke.mockResolvedValueOnce([]);

    await fetchPengiriman("2026-08-01", "2026-08-31");

    expect(invoke).toHaveBeenCalledWith("admin-stok", "pengiriman-list", {
      dateFrom: "2026-08-01",
      dateTo: "2026-08-31",
    });
  });

  it("melempar error saat server gagal", async () => {
    invoke.mockRejectedValueOnce(new Error("fetch gagal"));
    await expect(fetchPengiriman()).rejects.toThrow("fetch gagal");
  });

  it("fallback ke array kosong saat data null", async () => {
    invoke.mockResolvedValueOnce(null);
    await expect(fetchPengiriman()).resolves.toEqual([]);
  });
});

describe("createPengiriman", () => {
  const validPayload = {
    tanggal: "2026-08-24",
    namaPenerima: "Budi",
    noTelpPenerima: "08123456789",
    jumlahKarung: 5,
    isiKarung: "Gamis dan mukena campur",
    namaEkspedisi: "JNE",
    namaPengirim: "Siti",
  };

  it("mengirim isian form ke admin-stok", async () => {
    const inserted = { id: "pg1", pengiriman_no: "KRM-20260824-123" };
    invoke.mockResolvedValueOnce(inserted);

    const result = await createPengiriman(validPayload);

    expect(result).toEqual(inserted);
    expect(invoke).toHaveBeenCalledWith("admin-stok", "pengiriman-create", validPayload);
  });

  it("melempar error kalau server menolak", async () => {
    invoke.mockRejectedValueOnce(new Error("Tanggal wajib diisi."));
    await expect(createPengiriman({ ...validPayload, tanggal: "" })).rejects.toThrow(
      "Tanggal wajib diisi.",
    );
  });
});

describe("updatePengiriman", () => {
  const validPayload = {
    tanggal: "2026-08-24",
    namaPenerima: "Budi",
    jumlahKarung: 3,
    namaEkspedisi: "J&T",
    namaPengirim: "Siti",
  };

  it("mengirim id + isian form", async () => {
    const updated = { id: "pg4", nama_penerima: "Budi" };
    invoke.mockResolvedValueOnce(updated);

    const result = await updatePengiriman({ id: "pg4" }, validPayload);

    expect(result).toEqual(updated);
    expect(invoke).toHaveBeenCalledWith("admin-stok", "pengiriman-update", {
      ...validPayload,
      id: "pg4",
    });
  });

  it("melempar error kalau server gagal", async () => {
    invoke.mockRejectedValueOnce(new Error("Pengiriman tidak ditemukan."));
    await expect(updatePengiriman({ id: "pg4" }, validPayload)).rejects.toThrow(
      "Pengiriman tidak ditemukan.",
    );
  });
});

describe("deletePengiriman", () => {
  it("menghapus pengiriman berdasar id", async () => {
    invoke.mockResolvedValueOnce({ ok: true });

    await expect(deletePengiriman({ id: "pg5" })).resolves.toBeUndefined();

    expect(invoke).toHaveBeenCalledWith("admin-stok", "pengiriman-delete", { id: "pg5" });
  });

  it("melempar error saat hapus gagal", async () => {
    invoke.mockRejectedValueOnce(new Error("delete gagal"));
    await expect(deletePengiriman({ id: "pg5" })).rejects.toThrow("delete gagal");
  });
});
