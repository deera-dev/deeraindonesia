export const TRIP_STATUS_LABEL: Record<string, string> = {
  rencana: "Rencana",
  berjalan: "Berjalan",
  selesai: "Selesai",
  batal: "Batal",
};
export const TRIP_STATUSES = ["rencana", "berjalan", "selesai", "batal"];

export const BIAYA_KATEGORI = [
  { key: "bensin", label: "Bensin" },
  { key: "tol", label: "Tol" },
  { key: "transport", label: "Transport" },
  { key: "makan", label: "Makan" },
  { key: "penginapan", label: "Penginapan" },
  { key: "parkir", label: "Parkir" },
  { key: "lainnya", label: "Lainnya" },
];
export const BIAYA_LABEL: Record<string, string> = Object.fromEntries(
  BIAYA_KATEGORI.map((k) => [k.key, k.label]),
);

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${Math.round(Number(n) || 0).toLocaleString("id-ID")}`;
}

export function localDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const parseYmd = (s: string | null | undefined) => {
  const [y, m, d] = (s ?? "").split("-").map(Number);
  return { y, m, d };
};

export function fmtTanggalRange(
  mulai: string | null | undefined,
  selesai: string | null | undefined,
): string {
  const a = parseYmd(mulai);
  if (!a.y) return "";
  const b = parseYmd(selesai || mulai);
  if (!selesai || mulai === selesai) return `${a.d} ${BULAN[a.m! - 1]} ${a.y}`;
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${BULAN[b.m! - 1]} ${b.y}`;
  if (a.y === b.y) return `${a.d} ${BULAN[a.m! - 1]} – ${b.d} ${BULAN[b.m! - 1]} ${b.y}`;
  return `${a.d} ${BULAN[a.m! - 1]} ${a.y} – ${b.d} ${BULAN[b.m! - 1]} ${b.y}`;
}

export function durasiHari(
  mulai: string | null | undefined,
  selesai: string | null | undefined,
): number {
  const a = parseYmd(mulai);
  const b = parseYmd(selesai || mulai);
  if (!a.y || !b.y) return 0;
  return (
    Math.round((Date.UTC(b.y!, b.m! - 1, b.d!) - Date.UTC(a.y!, a.m! - 1, a.d!)) / 86400000) + 1
  );
}
