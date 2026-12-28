import { findPlaces } from "@deera/shared/features/search/hooks";
import { describe, expect, it } from "vitest";
import { router } from "../../router";
import { FINANCE_PLACES } from "./places";

const first = (query: string) => findPlaces(FINANCE_PLACES, query).places[0]?.title;

describe("FINANCE_PLACES", () => {
  it("only points at pages that exist, without repeated ids", () => {
    const known = Object.keys(router.routesByPath);
    for (const place of FINANCE_PLACES) expect(known).toContain(place.target?.page);
    expect(new Set(FINANCE_PLACES.map((p) => p.id)).size).toBe(FINANCE_PLACES.length);
  });

  it.each([
    ["utang karyawan", "Kasbon"],
    ["bikin gajian", "Periode gajian baru"],
    ["tarif", "Pengaturan Tarif"],
    ["pegawai", "Karyawan"],
  ])("finds %s", (query, title) => {
    expect(first(query)).toBe(title);
  });
});
