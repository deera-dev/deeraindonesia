import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/lib/edgeFunction", () => ({ invokeAction: vi.fn() }));

import { invokeAction } from "../../shared/lib/edgeFunction";
import { fetchKaryawanAktif, fetchKaryawanAll, saveKaryawan, toggleKaryawanAktif } from "./api";

const payload = {
  nama: "Siti",
  tim: "jahit",
  no_rekening: null as unknown,
  nama_bank: null as unknown,
  aktif: true,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchKaryawanAktif", () => {
  it("lists only active karyawan", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ id: "k1" }]);
    expect(await fetchKaryawanAktif()).toEqual([{ id: "k1" }]);
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-karyawan",
      "list",
      { onlyActive: true },
      "Data karyawan belum bisa dimuat.",
    );
  });
});

describe("fetchKaryawanAll", () => {
  it("lists all karyawan", async () => {
    vi.mocked(invokeAction).mockResolvedValue([{ id: "k1" }, { id: "k2" }]);
    expect(await fetchKaryawanAll()).toHaveLength(2);
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({});
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Sesi login sudah habis."));
    await expect(fetchKaryawanAll()).rejects.toThrow("Sesi login sudah habis.");
  });
});

describe("saveKaryawan", () => {
  it("sends a new karyawan with id null", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await saveKaryawan({ payload: payload as never, editing: null });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-karyawan",
      "save",
      { id: null, payload },
      "Data karyawan belum tersimpan.",
    );
  });

  it("sends the id when editing", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await saveKaryawan({ payload: payload as never, editing: { id: "k1" } });
    expect(vi.mocked(invokeAction).mock.calls[0][2]).toEqual({ id: "k1", payload });
  });

  it("passes on the error", async () => {
    vi.mocked(invokeAction).mockRejectedValue(new Error("Nama karyawan wajib diisi."));
    await expect(saveKaryawan({ payload: payload as never, editing: undefined })).rejects.toThrow(
      "Nama karyawan wajib diisi.",
    );
  });
});

describe("toggleKaryawanAktif", () => {
  it("flips aktif through set-aktif", async () => {
    vi.mocked(invokeAction).mockResolvedValue({ ok: true });
    await toggleKaryawanAktif({ id: "k1", aktif: true });
    expect(invokeAction).toHaveBeenCalledWith(
      "finance-karyawan",
      "set-aktif",
      { id: "k1", aktif: false },
      "Status karyawan belum tersimpan.",
    );
  });
});
