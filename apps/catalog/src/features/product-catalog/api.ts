import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";

export interface TerlarisRow {
  kode: string;
  periode: string;
}

async function readRows<T>(action: string): Promise<T[]> {
  try {
    const rows = await invokeEdgeFunction<T[] | null>("products", action, {});
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

async function readKodes(action: string): Promise<string[]> {
  const rows = await readRows<{ kode: string }>(action);
  return rows.map((r) => r.kode);
}

export function fetchSoldOutKodes(): Promise<string[]> {
  return readKodes("soldOut");
}

export function fetchLimitedStokKodes(): Promise<string[]> {
  return readKodes("limitedStok");
}

export function fetchBaruKodes(): Promise<string[]> {
  return readKodes("baru");
}

export function fetchTerlarisKodes(): Promise<TerlarisRow[]> {
  return readRows<TerlarisRow>("terlaris");
}
