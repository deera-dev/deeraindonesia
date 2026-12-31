const PRODUCT_ACTIONS = new Set([
  "tambah",
  "edit",
  "hapus",
  "nonaktifkan",
  "aktifkan",
  "stok-opname",
  "koreksi-stok",
  "stok-masuk-finishing",
  "stok-produksi",
  "batch-produksi",
  "hpp-simpan",
  "hpp-hapus",
  "studio-publish",
]);

export function isProductHistory(action: string | null | undefined): boolean {
  return !!action && (PRODUCT_ACTIONS.has(action) || action.startsWith("jahit-"));
}

export function historyName(item: {
  action?: string | null;
  nama?: string | null;
  snapshot?: { nama?: unknown } | null;
}): string | null {
  if (isProductHistory(item.action)) return null;
  return item.nama || (item.snapshot?.nama as string | undefined) || null;
}
