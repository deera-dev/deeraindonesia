import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => {
  const chain = {};
  for (const m of [
    "select",
    "eq",
    "order",
    "gte",
    "lte",
    "update",
    "insert",
    "delete",
    "in",
    "gt",
    "single",
    "maybeSingle",
  ]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve) => resolve({ data: null, error: null });
  return { supabase: { from: vi.fn().mockReturnValue(chain), _chain: chain } };
});

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  applyKasbonDeductionFromGajian,
  createOrAccumulateKasbon,
  deleteKasbon,
  fetchKasbonAll,
  getKasbonBelumLunasByKaryawanIds,
  payCicilan,
  updateKasbonJumlah,
  updateKasbonRiwayatItem,
} from "./api";

const chain = supabase._chain;
beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchKasbonAll", () => {
  it("lists kasbon through finance-kasbon", async () => {
    invokeAction.mockResolvedValue([{ id: "kb1" }]);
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
    invokeAction.mockResolvedValue({ accumulated: false });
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
    invokeAction.mockResolvedValue({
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
    invokeAction.mockResolvedValue({ accumulated: true });
    expect(await createOrAccumulateKasbon(args)).toEqual({
      accumulated: true,
      karyawanNama: "",
      newJumlah: 0,
    });
  });
});

describe("updateKasbonJumlah", () => {
  it("sends update-jumlah and maps the saldo", async () => {
    invokeAction.mockResolvedValue({ new_sisa: 20000, new_status: "belum" });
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
    invokeAction.mockResolvedValue({ new_sisa: 0, new_status: "lunas" });
    await updateKasbonJumlah({
      initial: { id: "kb1", jumlah: 100, sisa: 0, keterangan: null },
      jumlah: 100,
      tanggal: "2026-07-01",
    });
    expect(invokeAction.mock.calls[0][2].keterangan).toBeNull();
  });
});

describe("deleteKasbon", () => {
  it("sends remove with the id", async () => {
    invokeAction.mockResolvedValue({ ok: true });
    await deleteKasbon("kb1");
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-kasbon",
      "remove",
      { id: "kb1" },
      "Kasbon belum terhapus.",
    );
  });

  it("passes on the error", async () => {
    invokeAction.mockRejectedValue(new Error("Kasbon tidak ditemukan."));
    await expect(deleteKasbon("kb1")).rejects.toThrow("Kasbon tidak ditemukan.");
  });
});

describe("payCicilan", () => {
  it("sends pay and maps the saldo", async () => {
    invokeAction.mockResolvedValue({ new_sisa: 0, new_status: "lunas" });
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
    invokeAction.mockResolvedValue({ new_jumlah: 120000, new_sisa: 70000, new_status: "belum" });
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
    invokeAction.mockResolvedValue({ new_jumlah: 1, new_sisa: 1, new_status: "belum" });
    await updateKasbonRiwayatItem({
      kasbon: { id: "kb1", jumlah: 1, sisa: 1, cicilan: [], tambahan: [] },
      jenis: "cicilan",
      index: 0,
      tanggal: "2026-07-01",
      jumlah: 1,
    });
    expect(invokeAction.mock.calls[0][2].keterangan).toBeNull();
  });
});

describe("getKasbonBelumLunasByKaryawanIds", () => {
  it("returns empty when ids empty", async () => {
    const res = await getKasbonBelumLunasByKaryawanIds([]);
    expect(res).toEqual([]);
  });
  it("queries kasbon with ids", async () => {
    chain.then = (resolve) => resolve({ data: [{ id: "kb1" }], error: null });
    const res = await getKasbonBelumLunasByKaryawanIds(["k1"]);
    expect(res).toHaveLength(1);
  });
});

describe("applyKasbonDeductionFromGajian", () => {
  it("applies deduction and updates record", async () => {
    chain.then = (resolve) => resolve({ error: null });
    const kasbonRow = { id: "kb1", sisa: 100000, cicilan: [] };
    await applyKasbonDeductionFromGajian(kasbonRow, {
      jumlah: 50000,
      tanggal: "2026-07-01",
      keterangan: "gajian",
    });
    expect(chain.update).toHaveBeenCalled();
  });
});

describe("kasbon/api — gajian helpers error and null branches", () => {
  it("getKasbonBelumLunasByKaryawanIds throws on response.error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("err") });
    await expect(getKasbonBelumLunasByKaryawanIds(["k1"])).rejects.toThrow("err");
  });

  it("getKasbonBelumLunasByKaryawanIds returns [] when data null", async () => {
    chain.then = (resolve) => resolve({ data: null, error: null });
    expect(await getKasbonBelumLunasByKaryawanIds(["k1"])).toEqual([]);
  });

  it("getKasbonBelumLunasByKaryawanIds returns [] when ids is null", async () => {
    expect(await getKasbonBelumLunasByKaryawanIds(null)).toEqual([]);
  });

  it("applyKasbonDeductionFromGajian throws on response.error", async () => {
    chain.then = (resolve) => resolve({ data: null, error: new Error("apply fail") });
    await expect(
      applyKasbonDeductionFromGajian(
        { id: "kb1", sisa: 100, cicilan: [] },
        { jumlah: 50, tanggal: "2026-07-01", keterangan: "" },
      ),
    ).rejects.toThrow("apply fail");
  });

  it("applyKasbonDeductionFromGajian covers cicilan ?? [] and newSisa===0", async () => {
    chain.then = (resolve) => resolve({ error: null });
    await applyKasbonDeductionFromGajian(
      { id: "kb1", sisa: 100, cicilan: undefined },
      { jumlah: 100, tanggal: "2026-07-01", keterangan: "" },
    );
    expect(chain.update).toHaveBeenCalled();
  });
});
