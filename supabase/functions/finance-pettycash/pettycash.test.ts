import { describe, expect, it } from "vitest";
import { parseId, parsePayload, parseSaveInput } from "./pettycash.ts";

const valid = {
  tanggal: "2026-12-19",
  jenis: "keluar",
  kategori: " Operasional ",
  keterangan: "Beli plastik",
  jumlah: 25000,
};

describe("parsePayload", () => {
  it("accepts a valid payload and trims kategori", () => {
    expect(parsePayload(valid)).toEqual({ ...valid, kategori: "Operasional" });
  });

  it("turns a missing keterangan into null", () => {
    expect(parsePayload({ ...valid, keterangan: undefined }).keterangan).toBeNull();
  });

  it("drops extra fields", () => {
    expect(parsePayload({ ...valid, created_by: "x" })).not.toHaveProperty("created_by");
  });

  it("rejects a bad date", () => {
    expect(() => parsePayload({ ...valid, tanggal: "19/12/2026" })).toThrow("Tanggal tidak valid.");
  });

  it("rejects an unknown jenis", () => {
    expect(() => parsePayload({ ...valid, jenis: "pinjam" })).toThrow(
      "Jenis harus isi atau keluar.",
    );
  });

  it("rejects an empty kategori", () => {
    expect(() => parsePayload({ ...valid, kategori: "  " })).toThrow("Kategori wajib diisi.");
  });

  it("rejects a non-string keterangan", () => {
    expect(() => parsePayload({ ...valid, keterangan: 5 })).toThrow("Keterangan tidak valid.");
  });

  it.each([0, -100, 10.5, "1000", Number.NaN])("rejects jumlah %s", (jumlah) => {
    expect(() => parsePayload({ ...valid, jumlah })).toThrow(
      "Jumlah harus angka bulat lebih dari 0.",
    );
  });

  it("rejects a missing payload", () => {
    expect(() => parsePayload(undefined)).toThrow("Tanggal tidak valid.");
  });
});

describe("parseId", () => {
  it("returns a trimmed id", () => {
    expect(parseId({ id: " abc " })).toBe("abc");
  });

  it.each([undefined, null, {}, { id: "" }, { id: 7 }])("rejects %j", (raw) => {
    expect(() => parseId(raw)).toThrow("Data petty cash tidak ditemukan.");
  });
});

describe("parseSaveInput", () => {
  it("treats a missing id as a new entry", () => {
    expect(parseSaveInput({ payload: valid }).id).toBeNull();
  });

  it("keeps the id for an edit", () => {
    expect(parseSaveInput({ id: "abc", payload: valid }).id).toBe("abc");
  });

  it("rejects an empty id", () => {
    expect(() => parseSaveInput({ id: "", payload: valid })).toThrow(
      "Data petty cash tidak ditemukan.",
    );
  });
});
