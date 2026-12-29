import type { JarakInfo, Kesan, KunjunganStatus, Toko, TokoKunjungan } from "../schema";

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

function visitRank(r: TokoKunjungan): number {
  if (r.status === "berlangsung") return 0;
  if (r.status === "rencana") return r.hasil?.trim() ? 2 : 1;
  return r.status === "selesai" ? 3 : 4;
}

/**
 * Visiting order: the shop being visited, shops still to visit, shops to come
 * back to (planned, but with a note), then the finished ones. Inside a group
 * the computed route wins, then the distance, then the order of the plan.
 */
export function orderKunjungan(
  rows: TokoKunjungan[] | null | undefined,
  jarakByToko: ReadonlyMap<string, JarakInfo> | null = null,
  routeTokoIds: readonly string[] = [],
): TokoKunjungan[] {
  // Without a GPS point the route starts at a shop and leaves it out of the list: -1 puts it first.
  const onRoute = (r: TokoKunjungan) => routeTokoIds.indexOf(r.toko_id);
  const jarak = (r: TokoKunjungan) =>
    jarakByToko?.get(r.toko_id)?.distanceKm ?? Number.MAX_SAFE_INTEGER;
  return [...(rows ?? [])].sort(
    (a, b) =>
      visitRank(a) - visitRank(b) ||
      onRoute(a) - onRoute(b) ||
      jarak(a) - jarak(b) ||
      String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  );
}

export const isVisitOpen = (r: TokoKunjungan) =>
  r.status === "rencana" || r.status === "berlangsung";

export interface Outcome {
  key: "tertarik" | "belum_tertarik" | "tutup";
  label: string;
  status: KunjunganStatus;
  kesan?: Kesan;
}

export const OUTCOMES: Outcome[] = [
  { key: "tertarik", label: "Tertarik", status: "selesai", kesan: "tertarik" },
  { key: "belum_tertarik", label: "Belum tertarik", status: "selesai", kesan: "belum_tertarik" },
  { key: "tutup", label: "Tutup, balik lagi", status: "rencana" },
];

export function outcomeOf(status: KunjunganStatus, kesan: Kesan | ""): Outcome["key"] | null {
  return OUTCOMES.find((o) => o.kesan && o.status === status && o.kesan === kesan)?.key ?? null;
}

const CLOSED_NOTE = "Tutup, balik lagi";
export function withClosedNote(hasil: string): string {
  const text = hasil.trim();
  if (!text) return CLOSED_NOTE;
  return text.startsWith(CLOSED_NOTE) ? text : `${CLOSED_NOTE}. ${text}`;
}

export function fmtJarak(item: JarakInfo | null | undefined): string {
  if (!item) return "";
  return `${item.isEstimate && item.durationMin == null ? "± " : ""}${item.distanceKm.toFixed(1)} km${item.durationMin != null ? ` · ${Math.round(item.durationMin)} mnt` : ""}`;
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
