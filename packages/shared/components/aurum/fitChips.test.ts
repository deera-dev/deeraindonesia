import { describe, expect, it } from "vitest";
import { fitChips } from "./fitChips";

describe("fitChips", () => {
  it("semua muat: tidak ada yang disembunyikan", () => {
    expect(fitChips([80, 80, 80], 90, 6, 300, 0)).toBeNull();
  });

  it("lebar belum diketahui (0): tampilkan semua", () => {
    expect(fitChips([80, 80], 90, 6, 0, 0)).toBeNull();
  });

  it("yang tidak muat masuk Lainnya, urutan tetap", () => {
    expect(fitChips([80, 80, 80, 80], 90, 6, 300, 0)).toEqual([0, 1]);
  });

  it("pilihan aktif di belakang tetap tampil", () => {
    expect(fitChips([80, 80, 80, 80, 80], 90, 6, 300, 4)).toEqual([0, 4]);
  });

  it("kalau sempit sekali hanya pilihan aktif yang tampil", () => {
    expect(fitChips([150, 150, 150], 90, 6, 200, 2)).toEqual([2]);
  });
});
