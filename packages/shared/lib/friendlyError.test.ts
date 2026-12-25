import { afterEach, describe, expect, it, vi } from "vitest";
import { errorHint, friendlyError } from "./friendlyError";

afterEach(() => vi.restoreAllMocks());

describe("errorHint", () => {
  it("masalah internet", () => {
    expect(errorHint(new TypeError("Failed to fetch"))).toBe("Periksa internet lalu coba lagi.");
  });

  it("tidak punya izin", () => {
    expect(errorHint({ code: "42501", message: "permission denied for table sales" })).toMatch(
      /tidak punya izin/,
    );
    expect(errorHint({ status: 401, message: "JWT expired" })).toMatch(/tidak punya izin/);
  });

  it("data dobel", () => {
    expect(errorHint({ code: "23505", message: "duplicate key value" })).toBe(
      "Data yang sama sudah ada.",
    );
  });

  it("lainnya dan nilai bukan objek", () => {
    expect(errorHint("boom")).toBe("Coba lagi. Kalau masih gagal, hubungi admin.");
    expect(errorHint(null)).toBe("Coba lagi. Kalau masih gagal, hubungi admin.");
  });
});

describe("friendlyError", () => {
  it("kalimat ramah ke staff, detail teknis ke console", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new TypeError("Failed to fetch");
    expect(friendlyError("menyimpan transfer", err)).toBe(
      "Gagal menyimpan transfer. Periksa internet lalu coba lagi.",
    );
    expect(spy).toHaveBeenCalledWith("[menyimpan transfer]", err);
  });
});
