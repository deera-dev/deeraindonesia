import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/geocode", async () => {
  const real = await vi.importActual<Record<string, unknown>>("@deera/shared/lib/geocode");
  return { haversineKm: real.haversineKm, loadGoogleMaps: vi.fn() };
});
vi.mock("../hooks", async () => await vi.importActual<Record<string, unknown>>("../utils"));

import { useNextShop } from "./usePetaData";

const toko = (id: string, lat: number | null) => ({ id, nama: `Toko ${id}`, lat, lng: lat && 109 });
const row = (toko_id: string, over: object = {}) => ({
  id: `k-${toko_id}`,
  toko_id,
  status: "rencana",
  hasil: null,
  created_at: toko_id,
  ...over,
});
const A = toko("a", -6.9);
const B = toko("b", -6.8);
const C = toko("c", null);

function next(rows: object[], over: object = {}) {
  const { result } = renderHook(() =>
    useNextShop({
      rows,
      tokoById: new Map([A, B, C].map((t) => [t.id, t])),
      nearestMode: null,
      nearestShown: [],
      routeStops: [A, B],
      route: null,
      userPoint: null,
      ...over,
    } as never),
  );
  return result.current;
}

describe("useNextShop", () => {
  it("tanpa GPS memakai urutan rencana", () => {
    const { next: n, jarakByToko } = next([row("a"), row("b"), row("c")]);
    expect(n?.toko.id).toBe("a");
    expect(n?.jarak).toBeNull();
    expect(jarakByToko).toBeNull();
  });

  it("dengan GPS memilih yang paling dekat, jaraknya ditandai perkiraan", () => {
    const { next: n } = next([row("a"), row("b")], { userPoint: { lat: -6.79, lng: 109 } });
    expect(n?.toko.id).toBe("b");
    expect(n?.jarak).toMatchObject({ isEstimate: true });
    expect(n?.jarak?.distanceKm).toBeCloseTo(1.11, 1);
    expect(n?.directionsUrl).toContain("origin=-6.79%2C109");
  });

  it("rute yang sudah dihitung menang dari jarak lurus", () => {
    const { next: n } = next([row("a"), row("b")], {
      userPoint: { lat: -6.79, lng: 109 },
      route: { order: [A, B], totalKm: 3 },
    });
    expect(n?.toko.id).toBe("a");
  });

  it("sesudah satu selesai, yang berikutnya langsung naik; habis berarti kosong", () => {
    expect(next([row("a", { status: "selesai" }), row("b")]).next?.toko.id).toBe("b");
    expect(next([row("a", { status: "selesai" }), row("b", { status: "batal" })]).next).toBeNull();
  });

  it("yang tutup dan mau didatangi lagi ditaruh belakangan", () => {
    const rows = [row("a", { hasil: "Tutup, balik lagi" }), row("b")];
    expect(next(rows).next?.toko.id).toBe("b");
    expect(next([rows[0]]).next?.toko.id).toBe("a");
  });

  it("yang sedang dikunjungi selalu paling depan", () => {
    expect(next([row("a"), row("c", { status: "berlangsung" })]).next?.toko.id).toBe("c");
  });

  it("toko tanpa titik tetap punya tautan arah dari namanya", () => {
    expect(next([row("c")]).next?.directionsUrl).toContain("query=Toko%20c");
  });

  it("baris yang belum tersimpan di server dilewati dulu", () => {
    expect(next([row("a", { id: "tmp-a" }), row("b")]).next?.toko.id).toBe("b");
  });
});
