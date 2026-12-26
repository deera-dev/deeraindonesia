import type { Kesan, Toko } from "../schema";

export function distinctDaerahList(tokoList: Toko[] | null | undefined): string[] {
  const set = new Set((tokoList ?? []).map((t) => t.daerah).filter((d): d is string => !!d));
  return [...set].sort((a, b) => a.localeCompare(b, "id"));
}

export interface DaerahSummary {
  daerah: string;
  total: number;
  sudahApproach: number;
  tertarik: number;
  belumTertarik: number;
  belumApproach: number;
}

export function summarizeByDaerah(tokoList: Toko[] | null | undefined): DaerahSummary[] {
  const groups = new Map<string, DaerahSummary>();
  for (const t of tokoList ?? []) {
    const key = t.daerah?.trim() || "Belum Ditentukan";
    const g: DaerahSummary = groups.get(key) ?? {
      daerah: key,
      total: 0,
      sudahApproach: 0,
      tertarik: 0,
      belumTertarik: 0,
      belumApproach: 0,
    };
    g.total++;
    if (t.status_approach === "sudah") {
      g.sudahApproach++;
      if (t.kesan === "tertarik") g.tertarik++;
      if (t.kesan === "belum_tertarik") g.belumTertarik++;
    } else {
      g.belumApproach++;
    }
    groups.set(key, g);
  }
  const list = [...groups.values()];
  list.sort((a, b) => {
    if (a.daerah === "Belum Ditentukan") return 1;
    if (b.daerah === "Belum Ditentukan") return -1;
    return a.daerah.localeCompare(b.daerah, "id");
  });
  return list;
}

export const STATUS_APPROACH_LABEL: Record<string, string> = {
  belum: "Belum didatangi",
  sudah: "Sudah didatangi",
};
export const KESAN_LABEL: Record<Kesan, string> = {
  tertarik: "Tertarik",
  belum_tertarik: "Belum Tertarik",
};

export function buildGeocodeQueries(toko: Partial<Toko> | null | undefined): string[] {
  const alamat = toko?.alamat?.trim();
  const daerah = toko?.daerah?.trim();
  const nama = toko?.nama?.trim();
  const queries: string[] = [];

  if (alamat) {
    const full = [alamat];
    if (daerah && !alamat.toLowerCase().includes(daerah.toLowerCase())) full.push(daerah);
    full.push("Indonesia");
    queries.push(full.join(", "));

    const segments = alamat
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length > 2) {
      const simplified = segments.slice(-2);
      const simplifiedKey = simplified.join(" ").toLowerCase();
      if (daerah && !simplifiedKey.includes(daerah.toLowerCase())) simplified.push(daerah);
      simplified.push("Indonesia");
      queries.push(simplified.join(", "));
    }
  } else if (nama) {
    const full = [nama];
    if (daerah) full.push(daerah);
    full.push("Indonesia");
    queries.push(full.join(", "));
  }

  if (daerah) queries.push(`${daerah}, Indonesia`);
  if (nama) queries.push(`${nama}, Indonesia`);

  return [...new Set(queries)];
}

export function buildGeocodeQuery(toko: Partial<Toko> | null | undefined): string {
  return buildGeocodeQueries(toko)[0] ?? "Indonesia";
}

export function tokoWithLocation(tokoList: Toko[] | null | undefined): Toko[] {
  return (tokoList ?? []).filter((t) => t.lat != null && t.lng != null);
}

export function tokoNeedingGeocode(tokoList: Toko[] | null | undefined): Toko[] {
  return (tokoList ?? []).filter(
    (t) => (t.lat == null || t.lng == null) && (t.alamat?.trim() || t.daerah?.trim()),
  );
}

export function tokoAutoGeocodeQueue(tokoList: Toko[] | null | undefined): Toko[] {
  return (tokoList ?? []).filter(
    (t) =>
      (t.lat == null || t.lng == null) &&
      t.geocode_source !== "gagal" &&
      (t.alamat?.trim() || t.daerah?.trim() || t.nama?.trim()),
  );
}

export function filterToko(
  tokoList: Toko[] | null | undefined,
  {
    search = "",
    daerah = "",
    approach = "",
  }: { search?: string; daerah?: string; approach?: string } = {},
): Toko[] {
  const q = search.trim().toLowerCase();
  return (tokoList ?? []).filter((t) => {
    if (q && !`${t.nama ?? ""} ${t.alamat ?? ""} ${t.daerah ?? ""}`.toLowerCase().includes(q))
      return false;
    if (daerah && (t.daerah ?? "") !== daerah) return false;
    if (approach && t.status_approach !== approach) return false;
    return true;
  });
}

export function guessDaerahFromAddress(alamat: string | null | undefined): string {
  const parts = (alamat ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length && /^indonesia$/i.test(parts[parts.length - 1]!)) parts.pop();
  if (parts.length < 3) return "";
  const cand = parts[parts.length - 2]!;
  if (/^(kec\.?|kecamatan|jl\.?|jalan|desa|kel\.?|kelurahan)\b/i.test(cand)) return "";
  return cand.replace(/^(kota|kabupaten|kab\.?)\s+/i, "").trim();
}

const normNama = (s: string | null | undefined) =>
  (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function isDuplicateToko(
  item: { nama?: string | null; lat?: number | null; lng?: number | null },
  tokoList: Toko[] | null | undefined,
): boolean {
  const n = normNama(item.nama);
  return (tokoList ?? []).some((t) => {
    if (n && normNama(t.nama) === n) return true;
    if (t.lat == null || t.lng == null || item.lat == null || item.lng == null) return false;
    const dLat = (t.lat - item.lat) * 111;
    const dLng = (t.lng - item.lng) * 111 * Math.cos((item.lat * Math.PI) / 180);
    return Math.sqrt(dLat * dLat + dLng * dLng) < 0.05;
  });
}

export interface PlaceDetails {
  rating?: number | null;
  ratingCount?: number | null;
  website?: string | null;
  jamBuka?: string[];
  noHp?: string | null;
}

export function buildTokoPayloadFromPlace(
  item: { nama: string; alamat: string | null },
  details: PlaceDetails | null = null,
): {
  nama: string;
  alamat: string | null;
  daerah: string;
  no_hp: string;
  catatan: string;
  status_approach: "belum";
} {
  const lines = ["Dari Google Maps."];
  if (details?.rating != null) {
    lines.push(
      `Rating Google: ${details.rating}${details.ratingCount != null ? ` (${details.ratingCount} ulasan)` : ""}`,
    );
  }
  if (details?.website) lines.push(`Website: ${details.website}`);
  if (details?.jamBuka?.length) lines.push("Jam buka:", ...details.jamBuka);
  return {
    nama: item.nama,
    alamat: item.alamat,
    daerah: guessDaerahFromAddress(item.alamat),
    no_hp: details?.noHp ?? "",
    catatan: lines.join("\n"),
    status_approach: "belum",
  };
}
