import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/geocode", () => ({
  loadGoogleMaps: vi.fn(() => new Promise(() => {})),
}));

const { usePetaClusters, usePetaData } = await import("./usePetaData");

const toko = [
  { id: "a", nama: "A", daerah: "Brebes", status_approach: "belum", lat: -6.9, lng: 109 },
  { id: "b", nama: "B", daerah: "Tegal", status_approach: "sudah", lat: -6.8, lng: 109.1 },
  { id: "c", nama: "C", daerah: "Tegal", status_approach: "belum", lat: null, lng: null },
];

function rencanaOf(rows) {
  return { rows, byToko: new Map(rows.map((r) => [r.toko_id, r])) };
}

describe("usePetaData", () => {
  it("toko di rencana tetap tampil walau tersaring, dan rute tanpa yang selesai", () => {
    const rencana = rencanaOf([
      { toko_id: "a", status: "rencana" },
      { toko_id: "b", status: "selesai" },
    ]);
    const { result } = renderHook(() =>
      usePetaData(
        toko as never,
        rencana as never,
        { search: "", daerah: "Tegal", approach: "" } as never,
      ),
    );
    expect(result.current.filteredToko.map((t) => t.id)).toEqual(["b", "c"]);
    expect(result.current.visibleToko.map((t) => t.id).sort()).toEqual(["a", "b"]);
    expect(result.current.routeStops.map((t) => t.id)).toEqual(["a"]);
    expect(result.current.noLocCount).toBe(1);
    expect(result.current.statusByToko.get("b")).toBe("selesai");
  });
});

describe("usePetaClusters", () => {
  it("toko di rencana tidak ikut digabung", () => {
    const visible = toko.slice(0, 2);
    const { result } = renderHook(() =>
      usePetaClusters({
        visibleToko: visible,
        pelangganPins: [],
        showPelanggan: false,
        selected: new Map([["a", visible[0]]]),
        zoom: 20,
      } as never),
    );
    expect(result.current).toHaveLength(2);
    expect(result.current[0].items[0].id).toBe("a");
  });
});
