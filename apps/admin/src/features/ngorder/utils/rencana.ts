import type { JarakInfo, KunjunganStatus, Toko, TokoKunjungan } from "../schema";

export const KUNJUNGAN_STATUS_LABEL: Record<KunjunganStatus, string> = {
  rencana: "Rencana",
  berlangsung: "Sedang dikunjungi",
  selesai: "Selesai",
  batal: "Batal",
};

const KUNJUNGAN_ORDER: Record<string, number> = {
  berlangsung: 0,
  rencana: 1,
  selesai: 2,
  batal: 3,
};

export function sortRencana(
  rows: TokoKunjungan[] | null | undefined,
  jarakByToko: ReadonlyMap<string, JarakInfo> | null = null,
): TokoKunjungan[] {
  const done = (r: TokoKunjungan) => (r.status === "selesai" || r.status === "batal" ? 1 : 0);
  const jarak = (r: TokoKunjungan) => jarakByToko?.get(r.toko_id)?.distanceKm ?? Infinity;
  return [...(rows ?? [])].sort(
    (a, b) =>
      (jarakByToko ? done(a) - done(b) || jarak(a) - jarak(b) : 0) ||
      (KUNJUNGAN_ORDER[a.status] ?? 9) - (KUNJUNGAN_ORDER[b.status] ?? 9) ||
      String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  );
}

export function fmtJarak(item: JarakInfo | null | undefined): string {
  if (!item) return "";
  return `${item.distanceKm.toFixed(1)} km${item.durationMin != null ? ` · ${Math.round(item.durationMin)} mnt` : ""}`;
}

export function summarizeRencana(rows: TokoKunjungan[] | null | undefined): {
  total: number;
  rencana: number;
  berlangsung: number;
  selesai: number;
  batal: number;
} {
  const counts = { total: 0, rencana: 0, berlangsung: 0, selesai: 0, batal: 0 };
  for (const r of rows ?? []) {
    counts.total++;
    if (r.status in counts) counts[r.status]++;
  }
  return counts;
}

export function buildRencanaShareText(
  rows: TokoKunjungan[] | null | undefined,
  tokoById: Map<string, Toko>,
): string {
  const lines = ["*Rencana Kunjungan Ngorder*"];
  sortRencana(rows).forEach((r, i) => {
    const t = tokoById.get(r.toko_id);
    if (!t) return;
    const status = r.status === "rencana" ? "" : ` [${KUNJUNGAN_STATUS_LABEL[r.status]}]`;
    lines.push(`${i + 1}. ${t.nama}${t.daerah ? ` - ${t.daerah}` : ""}${status}`);
    if (r.hasil) lines.push(`   Hasil: ${r.hasil}`);
    if (r.request) lines.push(`   Request: ${r.request}`);
  });
  return lines.join("\n");
}
