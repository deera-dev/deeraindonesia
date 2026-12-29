import { findPlaces } from "@deera/shared/features/search/hooks";
import { describe, expect, it } from "vitest";
import { router } from "../../router";
import { NAV_GROUPS } from "../../shared/nav";
import { ADMIN_PLACES } from "./places";

const first = (query: string) => findPlaces(ADMIN_PLACES, query).places[0]?.title;

describe("ADMIN_PLACES", () => {
  it("only points at pages that exist", () => {
    const known = Object.keys(router.routesByPath);
    for (const place of ADMIN_PLACES) expect(known).toContain(place.target?.page);
  });

  it("holds every page of the menu, each with everyday words", () => {
    for (const page of NAV_GROUPS.flatMap((g) => g.pages)) {
      const place = ADMIN_PLACES.find((p) => p.id === page.to);
      expect(place?.title).toBe(page.label);
      expect(place?.words, page.to).not.toBe("");
    }
  });

  it("has no repeated ids", () => {
    const ids = ADMIN_PLACES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    ["untung rugi", "Keuangan"],
    ["bikin transfer", "Transfer baru"],
    ["cetak label", "Produk"],
    ["pindah barang", "Transfer Stok"],
    ["stok opname", "Hitung Stok"],
    ["qr", "Scan kartu jahit"],
  ])("finds %s", (query, title) => {
    expect(first(query)).toBe(title);
  });
});
