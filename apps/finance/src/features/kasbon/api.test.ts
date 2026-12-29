import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  createOrAccumulateKasbon,
  deleteKasbon,
  fetchKasbonAll,
  getKasbonBelumLunasByKaryawanIds,
  payCicilan,
  updateKasbonJumlah,
  updateKasbonRiwayatItem,
} from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchKasbonAll", () => {
  it("lists kasbon through finance-kasbon", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ id: "kb1" }]);
    expect(await fetchKasbonAll()).toEqual([{ id: "kb1" }]);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "list",
      {},
      "Data kasbon belum bisa dimuat.",
    );
  });
});

describe("createOrAccumulateKasbon", () => {
  const args = { karyawanId: "k1", tanggal: "2026-07-01", jumlah: 50000, keterangan: "x" };

  it("sends add and returns accumulated=false for a new kasbon", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ accumulated: false });
    expect(await createOrAccumulateKasbon({ ...args, existingRows: [] })).toEqual({
      accumulated: false,
    });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "add",
      args,
      "Kasbon belum tersimpan.",
    );
  });

  it("maps the accumulated result", async () => {
    vi.mocked(invokeAction).mockResolvedValue({
      accumulated: true,
      karyawan_nama: "Siti",
      new_jumlah: 150000,
    });
    expect(await createOrAccumulateKasbon(args)).toEqual({
      accumulated: true,
      karyawanNama: "Siti",
      newJumlah: 150000,
    });
  });

  it("fills defaults when the accumulated result has no name or total", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ accumulated: true });
    expect(await createOrAccumulateKasbon(args)).toEqual({
      accumulated: true,
      karyawanNama: "",
      newJumlah: 0,
    });
  });
});

describe("updateKasbonJumlah", () => {
  it("sends update-jumlah and maps the saldo", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ new_sisa: 20000, new_status: "belum" });
    const res = await updateKasbonJumlah({
      initial: { id: "kb1", jumlah: 100000, sisa: 50000, keterangan: "lama" },
      jumlah: 70000,
      tanggal: "2026-07-01",
      keterangan: "baru",
    });
    expect(res).toEqual({ newSisa: 20000, newStatus: "belum" });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "update-jumlah",
      { id: "kb1", jumlah: 70000, tanggal: "2026-07-01", keterangan: "baru" },
      "Kasbon belum tersimpan.",
    );
  });

  it("sends null keterangan when none is given", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ new_sisa: 0, new_status: "lunas" });
    await updateKasbonJumlah({
      initial: { id: "kb1", jumlah: 100, sisa: 0, keterangan: null },
      jumlah: 100,
      tanggal: "2026-07-01",
    });
    expect((vi.mocked(invokeAction).mock.calls[0]![2] as any).keterangan).toBeNull();
  });
});

describe("deleteKasbon", () => {
  it("sends remove with the id", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await deleteKasbon("kb1");
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "remove",
      { id: "kb1" },
      "Kasbon belum terhapus.",
    );
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Kasbon tidak ditemukan."));
    await expect(deleteKasbon("kb1")).rejects.toThrow("Kasbon tidak ditemukan.");
  });
});

describe("payCicilan", () => {
  it("sends pay and maps the saldo", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ new_sisa: 0, new_status: "lunas" });
    const res = await payCicilan({
      kasbon: { id: "kb1", sisa: 50000, cicilan: [] },
      jumlah: 50000,
      tanggal: "2026-07-01",
    });
    expect(res).toEqual({ newSisa: 0, newStatus: "lunas" });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "pay",
      { id: "kb1", tanggal: "2026-07-01", jumlah: 50000, keterangan: null },
      "Cicilan belum tersimpan.",
    );
  });
});

describe("updateKasbonRiwayatItem", () => {
  it("sends update-riwayat and maps the result", async () => {
    vi.mocked(invokeAction).mockResolvedValue({
      new_jumlah: 120000,
      new_sisa: 70000,
      new_status: "belum",
    });
    const res = await updateKasbonRiwayatItem({
      kasbon: { id: "kb1", jumlah: 100000, sisa: 50000, cicilan: [], tambahan: [] },
      jenis: "tambah",
      index: 0,
      tanggal: "2026-07-01",
      jumlah: 40000,
      keterangan: "edit",
    });
    expect(res).toEqual({ newJumlah: 120000, newSisa: 70000, newStatus: "belum" });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "update-riwayat",
      {
        id: "kb1",
        jenis: "tambah",
        index: 0,
        tanggal: "2026-07-01",
        jumlah: 40000,
        keterangan: "edit",
      },
      "Riwayat belum tersimpan.",
    );
  });

  it("sends null keterangan when none is given", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ new_jumlah: 1, new_sisa: 1, new_status: "belum" });
    await updateKasbonRiwayatItem({
      kasbon: { id: "kb1", jumlah: 1, sisa: 1, cicilan: [], tambahan: [] },
      jenis: "cicilan",
      index: 0,
      tanggal: "2026-07-01",
      jumlah: 1,
    });
    expect((vi.mocked(invokeAction).mock.calls[0]![2] as any).keterangan).toBeNull();
  });
});

describe("getKasbonBelumLunasByKaryawanIds", () => {
  it("returns empty without calling the server when ids are empty or null", async () => {
    expect(await getKasbonBelumLunasByKaryawanIds([])).toEqual([]);
    expect(await getKasbonBelumLunasByKaryawanIds(null)).toEqual([]);
    expect(invokeAction).not.toHaveBeenCalled();
  });

  it("asks finance-kasbon for the unpaid kasbon of those karyawan", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ id: "kb1" }]);
    const res = await getKasbonBelumLunasByKaryawanIds(["k1"]);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "list-belum-lunas",
      { karyawanIds: ["k1"] },
      "Kasbon yang belum lunas belum bisa dimuat.",
    );
    expect(res).toEqual([{ id: "kb1" }]);
  });

  it("passes on the function's error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("err"));
    await expect(getKasbonBelumLunasByKaryawanIds(["k1"])).rejects.toThrow("err");
  });
});
