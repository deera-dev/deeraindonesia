import { useMemo } from "react";
import { useBukuPotonganData } from "./hooks";
import { type BukuMaps, type BukuRow, flattenVariantMap, rowKey, sortRows } from "./utils";

/** Rows per product code, with target, stock, sold, and sent amounts by row key. */
export function useBukuList() {
  const { stokRows, expectedRows, soldMap, dikirimMap, rejectMap, tableError, loading, reload } =
    useBukuPotonganData();

  const maps = useMemo<BukuMaps>(() => {
    const actual: Record<string, number> = {};
    for (const row of stokRows) {
      const k = rowKey(row.kode, row.size, row.warna ?? "_");
      const pcs = [row.gudang, row.cideng, row.tegalgubug, row.ngorder];
      actual[k] = pcs.reduce((sum, n) => sum + (n ?? 0), actual[k] ?? 0);
    }
    const expected: Record<string, number> = {};
    for (const row of expectedRows) {
      expected[rowKey(row.kode, row.size, row.warna ?? "_")] = row.expected_qty ?? 0;
    }
    return {
      actual,
      expected,
      sold: flattenVariantMap(soldMap),
      dikirim: flattenVariantMap(dikirimMap),
      reject: flattenVariantMap(rejectMap),
    };
  }, [stokRows, expectedRows, soldMap, dikirimMap, rejectMap]);

  const rowsByKode = useMemo(() => {
    const byKode: Record<string, Map<string, BukuRow>> = {};
    for (const row of [...stokRows, ...expectedRows]) {
      const warna = row.warna ?? "_";
      const rows = (byKode[row.kode] ??= new Map());
      const k = rowKey(row.kode, row.size, warna);
      if (!rows.has(k)) rows.set(k, { kode: row.kode, size: row.size, warna });
    }
    return Object.fromEntries(
      Object.entries(byKode).map(([kode, rows]) => [kode, sortRows([...rows.values()])]),
    );
  }, [stokRows, expectedRows]);

  return { maps, rowsByKode, tableError, loading, reload };
}
