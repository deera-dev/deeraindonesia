import { findPlaces } from "@deera/shared/features/search/hooks";
import { describe, expect, it } from "vitest";
import { router } from "../../router";
import { POS_PLACES } from "./places";

const first = (query: string) => findPlaces(POS_PLACES, query).places[0]?.title;

describe("POS_PLACES", () => {
  it("only points at pages that exist, without repeated ids", () => {
    const known = Object.keys(router.routesByPath);
    for (const place of POS_PLACES) expect(known).toContain(place.target?.page);
    expect(new Set(POS_PLACES.map((p) => p.id)).size).toBe(POS_PLACES.length);
  });

  it.each([
    ["titip", "Keep"],
    ["tambah pembeli", "Tambah pelanggan"],
    ["laporan pasar", "Laporan pasar"],
    ["log", "Riwayat Perubahan"],
  ])("finds %s", (query, title) => {
    expect(first(query)).toBe(title);
  });
});
