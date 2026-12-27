
export function isBaru(createdAt, days = 14) {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return false;
  const diffMs = Date.now() - created;
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

export function filterProducts(products, query) {
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return [];
  return (products ?? []).filter((p) => {
    const kode = (p.kode ?? "").toLowerCase();
    const nama = (p.nama ?? "").toLowerCase();
    return kode.includes(q) || nama.includes(q);
  });
}


export function sortCatalogProducts(products) {
  return [...(products ?? [])]
    .filter((p) => !!p.image)
    .sort((a, b) => {
      const d = (b.created_at ?? "").localeCompare(a.created_at ?? "");
      if (d !== 0) return d;
      return (a.nama ?? "").localeCompare(b.nama ?? "", "id", { sensitivity: "base" });
    });
}


export function getFilterOptions(products) {
  const bahanSet = new Set();
  const ukuranSet = new Set();
  for (const p of products ?? []) {
    if (p.bahan) bahanSet.add(p.bahan);
    for (const v of p.variants ?? []) {
      if (v.size) ukuranSet.add(v.size);
    }
  }
  return {
    bahanList: [...bahanSet].sort((a, b) => a.localeCompare(b)),
    ukuranList: [...ukuranSet].sort((a, b) => a.localeCompare(b)),
  };
}

export function filterByAttributes(products, { bahan, ukuran } = {}) {
  if (!bahan && !ukuran) return products ?? [];
  return (products ?? []).filter((p) => {
    const matchBahan = !bahan || p.bahan === bahan;
    const matchUkuran = !ukuran || (p.variants ?? []).some((v) => v.size === ukuran);
    return matchBahan && matchUkuran;
  });
}

const PERIODE_PRIORITY = ["7d", "30d", "90d", "all"];

export function pickBestPeriode(a, b) {
  if (!a) return b;
  if (!b) return a;
  return PERIODE_PRIORITY.indexOf(a) <= PERIODE_PRIORITY.indexOf(b) ? a : b;
}

export const TERLARIS_LABELS = {
  "7d": "Terlaris Minggu Ini",
  "30d": "Terlaris Bulan Ini",
  "90d": "Terlaris 3 Bulan",
  all: "Best Seller",
};

export { GROSIR_POINTS, GROSIR_STEPS } from "../../shared/lib/wholesale";

export function countSeriWarna(product) {
  return (product?.warna ?? []).filter((w) => w && w !== "_").length;
}
