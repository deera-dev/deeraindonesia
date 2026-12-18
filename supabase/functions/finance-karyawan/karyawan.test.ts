import { describe, expect, it } from "vitest";
import {
  parseId,
  parseListInput,
  parsePayload,
  parseSaveInput,
  parseSetAktifInput,
} from "./karyawan.ts";

const valid = {
  nama: " Siti ",
  tim: "jahit",
  no_rekening: " 123 ",
  nama_bank: "",
  aktif: true,
};

describe("parsePayload", () => {
  it("trims text and turns empty text into null", () => {
    expect(parsePayload(valid)).toEqual({
      nama: "Siti",
      tim: "jahit",
      no_rekening: "123",
      nama_bank: null,
      aktif: true,
    });
  });

  it("accepts missing optional fields", () => {
    const { no_rekening, nama_bank, ...rest } = valid;
    expect(parsePayload(rest)).toMatchObject({ no_rekening: null, nama_bank: null });
  });

  it("drops extra fields", () => {
    expect(parsePayload({ ...valid, catatan: "x" })).not.toHaveProperty("catatan");
  });

  it("rejects an empty nama", () => {
    expect(() => parsePayload({ ...valid, nama: " " })).toThrow("Nama karyawan wajib diisi.");
  });

  it("rejects an empty tim", () => {
    expect(() => parsePayload({ ...valid, tim: "" })).toThrow("Tim wajib dipilih.");
  });

  it("rejects a non-boolean aktif", () => {
    expect(() => parsePayload({ ...valid, aktif: "true" })).toThrow("Status aktif tidak valid.");
  });

  it("rejects a non-string no_rekening", () => {
    expect(() => parsePayload({ ...valid, no_rekening: 123 })).toThrow(
      "Nomor rekening tidak valid.",
    );
  });

  it("rejects a missing payload", () => {
    expect(() => parsePayload(undefined)).toThrow("Nama karyawan wajib diisi.");
  });
});

describe("parseId", () => {
  it.each([undefined, null, {}, { id: " " }, { id: 1 }])("rejects %j", (raw) => {
    expect(() => parseId(raw)).toThrow("Data karyawan tidak ditemukan.");
  });
});

describe("parseSaveInput", () => {
  it("treats a missing id as a new karyawan", () => {
    expect(parseSaveInput({ payload: valid }).id).toBeNull();
  });

  it("keeps the id for an edit", () => {
    expect(parseSaveInput({ id: "k1", payload: valid }).id).toBe("k1");
  });
});

describe("parseSetAktifInput", () => {
  it("returns id and target status", () => {
    expect(parseSetAktifInput({ id: "k1", aktif: false })).toEqual({ id: "k1", aktif: false });
  });

  it("rejects a missing status", () => {
    expect(() => parseSetAktifInput({ id: "k1" })).toThrow("Status aktif tidak valid.");
  });
});

describe("parseListInput", () => {
  it("only filters when onlyActive is true", () => {
    expect(parseListInput({ onlyActive: true })).toEqual({ onlyActive: true });
    expect(parseListInput({ onlyActive: "yes" })).toEqual({ onlyActive: false });
    expect(parseListInput(undefined)).toEqual({ onlyActive: false });
  });
});
