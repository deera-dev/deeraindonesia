import { describe, expect, it } from "vitest";
import { errorText } from "./errors";

const A = "Kasbon belum tersimpan.";

describe("errorText", () => {
  it("explains a lost connection", () => {
    expect(errorText(A, new TypeError("Failed to fetch"))).toBe(
      "Kasbon belum tersimpan. Koneksi internet terputus. Cek internet lalu coba lagi.",
    );
  });

  it("explains an expired session", () => {
    expect(errorText(A, { message: "JWT expired", code: "PGRST301" })).toContain(
      "Sesi login sudah habis",
    );
  });

  it("explains a permission problem", () => {
    expect(
      errorText(A, { message: "new row violates row-level security policy", code: "42501" }),
    ).toContain("tidak punya izin");
  });

  it("explains a duplicate", () => {
    expect(errorText(A, { message: "duplicate key value", code: "23505" })).toBe(
      "Kasbon belum tersimpan. Data yang sama sudah ada.",
    );
  });

  it("explains data still in use", () => {
    expect(errorText(A, { message: "violates foreign key", code: "23503" })).toContain(
      "masih dipakai",
    );
  });

  it("explains a timeout", () => {
    expect(
      errorText(A, { message: "canceling statement due to statement timeout", code: "57014" }),
    ).toContain("terlalu lama");
  });

  it("keeps our own plain Error message", () => {
    expect(
      errorText("Periode belum dibuat.", new Error("Periode dengan tanggal Sabtu ini sudah ada.")),
    ).toBe("Periode belum dibuat. Periode dengan tanggal Sabtu ini sudah ada.");
  });

  it("shows unknown technical errors as detail for the admin", () => {
    expect(errorText(A, { message: "column x does not exist", code: "42703" })).toBe(
      "Kasbon belum tersimpan. Coba lagi. Kalau masih gagal, kirim pesan ini ke admin: column x does not exist",
    );
  });

  it("handles an empty error", () => {
    expect(errorText(A, undefined)).toBe(
      "Kasbon belum tersimpan. Coba lagi. Kalau masih gagal, hubungi admin.",
    );
  });
});
