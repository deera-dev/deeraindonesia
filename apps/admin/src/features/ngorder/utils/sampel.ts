import type { ProductLike, SampelKirimanItem } from "../schema";

export function latestItemByKode(
  items: SampelKirimanItem[] | null | undefined,
): Map<string, SampelKirimanItem> {
  const map = new Map<string, SampelKirimanItem>();
  for (const item of items ?? []) {
    const existing = map.get(item.kode);
    if (!existing || item.created_at > existing.created_at) {
      map.set(item.kode, item);
    }
  }
  return map;
}

export interface TokoItemsSummary {
  latestByKode: Map<string, SampelKirimanItem>;
  dipilih: SampelKirimanItem[];
  tidakDipilih: SampelKirimanItem[];
  pending: SampelKirimanItem[];
  belumDikirim: ProductLike[];
  counts: {
    dikirim: number;
    dipilih: number;
    tidakDipilih: number;
    pending: number;
    belumDikirim: number;
  };
}

export function summarizeTokoItems(
  items: SampelKirimanItem[] | null | undefined,
  allProducts: ProductLike[] = [],
): TokoItemsSummary {
  const latestByKode = latestItemByKode(items);
  const entries = [...latestByKode.values()];

  const dipilih = entries.filter((i) => i.status === "dipilih");
  const tidakDipilih = entries.filter((i) => i.status === "tidak_dipilih");
  const pending = entries.filter((i) => i.status === "pending");

  const belumDikirim = (allProducts ?? []).filter((p) => !latestByKode.has(p.kode));

  return {
    latestByKode,
    dipilih,
    tidakDipilih,
    pending,
    belumDikirim,
    counts: {
      dikirim: entries.length,
      dipilih: dipilih.length,
      tidakDipilih: tidakDipilih.length,
      pending: pending.length,
      belumDikirim: belumDikirim.length,
    },
  };
}

export const STATUS_LABEL: Record<string, string> = {
  dipilih: "Dipilih",
  tidak_dipilih: "Tidak Dipilih",
  pending: "Menunggu",
};
