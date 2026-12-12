// Agregasi qty yang sedang di-Keep (dipesan tapi belum dibayar, format
// item sama dgn sales.items — lihat CLAUDE.md §6 "keep_orders") — dipakai
// utk badge "N di-Keep" di tim gudang (admin, ProductCard/ProductDetailModal)
// & tim pasar (pos, WarnaPanel saat kasir pilih warna utk dijual).
//
// SENGAJA tidak mengurangi stok yang ditampilkan (Keep bukan penjualan,
// stok_warna tidak disentuh sampai dibayar) — badge ini CUMA info
// tambahan supaya tim tau sebagian stok yang keliatan sudah "terpakai",
// keputusan jual/tidak tetap di tangan tim.
export interface KeepItemWarna {
  nama?: string | null;
  qty?: number | string | null;
}

export interface KeepItem {
  kode?: string | null;
  size?: string | null;
  qty?: number | string | null;
  warna?: KeepItemWarna[] | string | null;
}

export type KeepQtyByKode = Record<string, number>;
export type KeepQtyDetail = Record<string, Record<string, Record<string, number>>>;

function itemQty(item: KeepItem | null | undefined): number {
  if (Array.isArray(item?.warna)) {
    return item.warna.reduce((s, w) => s + (Number(w?.qty) || 0), 0);
  }
  return Number(item?.qty) || 0;
}

export function aggregateKeepQtyByKode(
  items: (KeepItem | null | undefined)[] | null | undefined,
): KeepQtyByKode {
  const map: KeepQtyByKode = {};
  for (const item of items ?? []) {
    if (!item?.kode) continue;
    map[item.kode] = (map[item.kode] ?? 0) + itemQty(item);
  }
  return map;
}

// Lebih rinci: per kode -> size -> warna, utk breakdown per-warna (mis.
// WarnaPanel kasir POS, atau "Stok per Warna" di ProductDetailModal admin).
export function aggregateKeepQtyByKodeSizeWarna(
  items: (KeepItem | null | undefined)[] | null | undefined,
): KeepQtyDetail {
  const map: KeepQtyDetail = {};
  for (const item of items ?? []) {
    if (!item?.kode || !item?.size || !Array.isArray(item.warna)) continue;
    for (const w of item.warna) {
      const warna = w?.nama;
      const qty = Number(w?.qty) || 0;
      if (!warna || qty <= 0) continue;
      const bySize = (map[item.kode] ??= {});
      const byWarna = (bySize[item.size] ??= {});
      byWarna[warna] = (byWarna[warna] ?? 0) + qty;
    }
  }
  return map;
}
