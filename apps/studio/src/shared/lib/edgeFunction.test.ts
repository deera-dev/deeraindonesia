import { describe, expect, it } from "vitest";
import { serverErrorMessage } from "./edgeFunction";

const FALLBACK = "Konten gagal dimuat. Coba muat ulang halaman.";

describe("serverErrorMessage", () => {
  it("keeps clear messages written by Studio's own server code", () => {
    expect(serverErrorMessage("Kredit fal.ai habis.", FALLBACK)).toBe("Kredit fal.ai habis.");
    expect(serverErrorMessage("Caption tidak boleh kosong.", FALLBACK)).toBe(
      "Caption tidak boleh kosong.",
    );
  });

  it("uses the fallback when the server says nothing", () => {
    expect(serverErrorMessage(null, FALLBACK)).toBe(FALLBACK);
    expect(serverErrorMessage("  ", FALLBACK)).toBe(FALLBACK);
  });

  it("turns permission, duplicate and network errors into plain advice", () => {
    expect(serverErrorMessage("permission denied for table content_posts", FALLBACK)).toBe(
      "Akun ini tidak punya izin. Coba keluar lalu masuk lagi.",
    );
    expect(serverErrorMessage("JWT expired", FALLBACK)).toBe(
      "Akun ini tidak punya izin. Coba keluar lalu masuk lagi.",
    );
    expect(serverErrorMessage('duplicate key value violates unique constraint "x"', FALLBACK)).toBe(
      "Data yang sama sudah ada.",
    );
    expect(serverErrorMessage("Failed to fetch", FALLBACK)).toBe(
      "Periksa internet lalu coba lagi.",
    );
  });

  it("hides other technical errors behind the fallback", () => {
    expect(serverErrorMessage('relation "ai_x" does not exist', FALLBACK)).toBe(FALLBACK);
    expect(serverErrorMessage("Unknown action: foo", FALLBACK)).toBe(FALLBACK);
    expect(serverErrorMessage("Edge Function returned a non-2xx status code", FALLBACK)).toBe(
      FALLBACK,
    );
  });
});
