import { describe, expect, it } from "vitest";
import {
  parseAddInput,
  parseId,
  parseKaryawanIds,
  parsePayInput,
  parseUpdateJumlahInput,
  parseUpdateRiwayatInput,
} from "./kasbon.ts";

describe("parseAddInput", () => {
  it("maps to the add_kasbon arguments", () => {
    expect(
      parseAddInput({ karyawanId: " k1 ", tanggal: "2026-12-19", jumlah: 100000, keterangan: "x" }),
    ).toEqual({
      p_karyawan_id: "k1",
      p_tanggal: "2026-12-19",
      p_jumlah: 100000,
      p_keterangan: "x",
    });
  });

  it("turns a missing keterangan into null", () => {
    expect(
      parseAddInput({ karyawanId: "k1", tanggal: "2026-12-19", jumlah: 1 }).p_keterangan,
    ).toBeNull();
  });

  it("rejects a missing karyawan", () => {
    expect(() => parseAddInput({ tanggal: "2026-12-19", jumlah: 1 })).toThrow(
      "Karyawan wajib dipilih.",
    );
  });

  it("rejects a bad date", () => {
    expect(() => parseAddInput({ karyawanId: "k1", tanggal: "19-12-2026", jumlah: 1 })).toThrow(
      "Tanggal tidak valid.",
    );
  });

  it.each([0, -1, 1.5, "100"])("rejects jumlah %s", (jumlah) => {
    expect(() => parseAddInput({ karyawanId: "k1", tanggal: "2026-12-19", jumlah })).toThrow(
      "Jumlah kasbon harus lebih dari 0.",
    );
  });

  it("rejects a non-string keterangan", () => {
    expect(() =>
      parseAddInput({ karyawanId: "k1", tanggal: "2026-12-19", jumlah: 1, keterangan: 3 }),
    ).toThrow("Keterangan tidak valid.");
  });
});

describe("parsePayInput", () => {
  it("maps to the pay_kasbon arguments", () => {
    expect(parsePayInput({ id: "kb1", tanggal: "2026-12-19", jumlah: 5000 })).toEqual({
      p_kasbon_id: "kb1",
      p_tanggal: "2026-12-19",
      p_jumlah: 5000,
      p_keterangan: null,
    });
  });

  it("rejects a missing id", () => {
    expect(() => parsePayInput({ tanggal: "2026-12-19", jumlah: 1 })).toThrow(
      "Kasbon tidak ditemukan.",
    );
  });

  it("rejects a zero amount", () => {
    expect(() => parsePayInput({ id: "kb1", tanggal: "2026-12-19", jumlah: 0 })).toThrow(
      "Jumlah bayar harus lebih dari 0.",
    );
  });
});

describe("parseUpdateJumlahInput", () => {
  it("maps to the update_kasbon_jumlah arguments", () => {
    expect(
      parseUpdateJumlahInput({
        id: "kb1",
        tanggal: "2026-12-01",
        jumlah: 200000,
        keterangan: null,
      }),
    ).toEqual({
      p_kasbon_id: "kb1",
      p_jumlah: 200000,
      p_tanggal: "2026-12-01",
      p_keterangan: null,
    });
  });
});

describe("parseUpdateRiwayatInput", () => {
  const valid = { id: "kb1", jenis: "cicilan", index: 0, tanggal: "2026-12-10", jumlah: 40000 };

  it("maps to the update_kasbon_riwayat arguments", () => {
    expect(parseUpdateRiwayatInput(valid)).toEqual({
      p_kasbon_id: "kb1",
      p_jenis: "cicilan",
      p_index: 0,
      p_tanggal: "2026-12-10",
      p_jumlah: 40000,
      p_keterangan: null,
    });
  });

  it("accepts jenis tambah", () => {
    expect(parseUpdateRiwayatInput({ ...valid, jenis: "tambah" }).p_jenis).toBe("tambah");
  });

  it("rejects an unknown jenis", () => {
    expect(() => parseUpdateRiwayatInput({ ...valid, jenis: "bayar" })).toThrow(
      "Jenis riwayat tidak dikenal.",
    );
  });

  it.each([-1, 1.5, "0", undefined])("rejects index %s", (index) => {
    expect(() => parseUpdateRiwayatInput({ ...valid, index })).toThrow("Riwayat tidak ditemukan.");
  });
});

describe("parseId", () => {
  it.each([undefined, null, {}, { id: "" }])("rejects %j", (raw) => {
    expect(() => parseId(raw)).toThrow("Kasbon tidak ditemukan.");
  });
});

describe("parseKaryawanIds", () => {
  it("returns unique trimmed ids", () => {
    expect(parseKaryawanIds({ karyawanIds: ["k1", " k1 ", "k2"] })).toEqual(["k1", "k2"]);
  });

  it("returns an empty list when none are given", () => {
    expect(parseKaryawanIds({})).toEqual([]);
  });

  it.each([{ karyawanIds: "k1" }, { karyawanIds: [""] }, { karyawanIds: [1] }])(
    "rejects %j",
    (raw) => {
      expect(() => parseKaryawanIds(raw)).toThrow("Daftar karyawan tidak valid.");
    },
  );
});

describe("batas jumlah kasbon", () => {
  it("menolak kasbon di atas Rp 100.000.000 dengan pesan jelas", () => {
    expect(() =>
      parseAddInput({ karyawanId: "k1", tanggal: "2026-12-27", jumlah: 999_999_999_999 }),
    ).toThrow("Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.");
    expect(() =>
      parseUpdateJumlahInput({ id: "x", tanggal: "2026-12-27", jumlah: 100_000_001 }),
    ).toThrow("Jumlah terlalu besar");
  });

  it("menerima tepat Rp 100.000.000", () => {
    expect(
      parseAddInput({ karyawanId: "k1", tanggal: "2026-12-27", jumlah: 100_000_000 }).p_jumlah,
    ).toBe(100_000_000);
  });
});
