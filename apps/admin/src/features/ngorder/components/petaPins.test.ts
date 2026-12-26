import { describe, expect, it } from "vitest";
import { hasLoc, isApproxPin, orderLabel, PIN, tokoPinUrl } from "./petaPins";

describe("petaPins", () => {
  it("warna pin toko mengikuti status didatangi dan kesan", () => {
    expect(tokoPinUrl({ status_approach: "belum" } as never)).toBe(PIN.belum);
    expect(tokoPinUrl({ status_approach: "sudah", kesan: "tertarik" } as never)).toBe(PIN.tertarik);
    expect(tokoPinUrl({ status_approach: "sudah", kesan: "belum_tertarik" } as never)).toBe(
      PIN.belumTertarik,
    );
    expect(tokoPinUrl({ status_approach: "sudah", kesan: null } as never)).toBe(PIN.kosong);
  });

  it("pin pelanggan perkiraan dikenali dari sumber geocode", () => {
    expect(isApproxPin({ geocode_source: "approx-daerah" })).toBe(true);
    expect(isApproxPin({ geocode_source: "approx-nama" })).toBe(true);
    expect(isApproxPin({ geocode_source: "manual" })).toBe(false);
  });

  it("label urutan kosong tidak ditampilkan", () => {
    expect(orderLabel("")).toBeUndefined();
    expect(orderLabel("2")).toMatchObject({ text: "2" });
  });

  it("hasLoc hanya untuk toko dengan lat dan lng", () => {
    expect(hasLoc({ lat: 1, lng: 2 } as never)).toBe(true);
    expect(hasLoc({ lat: null, lng: 2 } as never)).toBe(false);
  });
});
