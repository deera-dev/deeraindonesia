import { useProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import { byUse } from "@deera/shared/lib/suggest";
import { useMemo } from "react";
import {
  useBukuPotonganInfo,
  useCycleCountDueList,
  useJahitDikerjakan,
  useNewPieces,
  useStokWarnaAll,
} from "./hooks";
import type { CountedMap, LocKey } from "./schema";
import {
  bukuCompare,
  type CountFilter,
  dikerjakanKey,
  fillMissingStokRows,
  productLocTotal,
  sortProductsTerbaru,
  sortRows,
  stillDue,
  stockFirst,
  uncheckedByRow,
} from "./utils";

/** Everything the count page lists: stock per code, filters and their counts, order. */
export function useCountList({
  loc,
  counted,
  filter,
  search,
  openKode,
}: {
  loc: string | null;
  counted: CountedMap;
  filter: CountFilter;
  search: string;
  openKode: string | null;
}) {
  const { products, loading: prodLoading } = useProducts();
  const { stokRows, loading: stokLoading } = useStokWarnaAll();
  const { rows: dikerjakanRows } = useJahitDikerjakan();
  const buku = useBukuPotonganInfo();
  const { newPieces } = useNewPieces();

  const locTotals = useMemo(() => {
    const t: Record<string, number> = { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
    for (const r of stokRows)
      for (const k of Object.keys(t)) t[k] = (t[k] ?? 0) + (r[k as LocKey] ?? 0);
    return { ...t, semua: t.gudang! + t.cideng! + t.tegalgubug! + t.ngorder! };
  }, [stokRows]);

  const stokByKode = useMemo(() => {
    const map: Record<string, typeof stokRows> = {};
    for (const row of stokRows) (map[row.kode] ??= []).push(row);
    for (const p of products ?? []) map[p.kode] = fillMissingStokRows(p, map[p.kode] ?? []);
    for (const kode of Object.keys(map)) map[kode] = sortRows(map[kode]!);
    return map;
  }, [stokRows, products]);
  const allStokRows = useMemo(() => Object.values(stokByKode).flat(), [stokByKode]);
  const rowsOf = (kode: string) => stokByKode[kode] ?? [];
  const uncheckedOf = (kode: string) =>
    loc === "gudang" || loc === "semua" ? uncheckedByRow(newPieces, rowsOf(kode)) : {};

  const dikerjakanMap = useMemo(
    () =>
      Object.fromEntries(
        dikerjakanRows.map((r) => [dikerjakanKey(r.kode, r.size), r.total_dikerjakan]),
      ),
    [dikerjakanRows],
  );

  const locCounted = (loc && counted[loc]) || {};
  const sorted = useMemo(() => sortProductsTerbaru(products ?? []), [products]);
  const { dueList } = useCycleCountDueList({ products: sorted, loc: loc ?? "" });
  const due = stillDue(loc === "semua" ? [] : dueList, locCounted);

  const inFilter: Record<CountFilter, (p: Product) => boolean> = {
    belum: (p) => !locCounted[p.kode],
    beda: (p) => !!bukuCompare(buku, p.kode, rowsOf(p.kode))?.selisih,
    tempo: (p) => due.has(p.kode),
    sudah: (p) => !!locCounted[p.kode],
    semua: () => true,
  };
  const countOf = (f: CountFilter) => sorted.filter(inFilter[f]).length;
  const q = search.trim().toLowerCase();
  const found = sorted.filter(
    (p) => !q || p.kode.toLowerCase().includes(q) || (p.bahan ?? "").toLowerCase().includes(q),
  );
  const dueOrder = [...due.keys()];
  const visible = found
    .filter(inFilter[filter])
    .sort((a, b) => (filter === "tempo" ? dueOrder.indexOf(a.kode) - dueOrder.indexOf(b.kode) : 0));
  const { withStock, empty } = stockFirst(visible, (kode) =>
    productLocTotal(rowsOf(kode), loc ?? ""),
  );
  const ordered = filter === "belum" ? [...withStock, ...empty] : visible;

  const openProduct = openKode ? sorted.find((p) => p.kode === openKode) : null;
  const nextKode = openKode
    ? (ordered.find((p) => p.kode !== openKode && !locCounted[p.kode])?.kode ?? null)
    : null;

  const words = useMemo(
    () => [...(products ?? []).map((p) => p.kode), ...byUse((products ?? []).map((p) => p.bahan))],
    [products],
  );

  return {
    words,
    loading: prodLoading || stokLoading,
    total: sorted.length,
    counts: {
      belum: countOf("belum"),
      beda: countOf("beda"),
      tempo: due.size,
      sudah: countOf("sudah"),
    },
    buku,
    due,
    locCounted,
    locTotals,
    allStokRows,
    dikerjakanMap,
    rowsOf,
    uncheckedOf,
    foundAny: found.length > 0,
    ordered,
    withStock,
    empty,
    openProduct,
    nextKode,
  };
}
