import type { Generation, GenerationSet, GenerationSetStatus } from "./schema";

export const PAGE_SIZE = 10;

export const ROLE_LABELS: Record<string, string> = {
  utama: "Utama",
  angle: "Angle (Belakang)",
  seri: "Seri Warna",
  seri_angle: "Seri Warna (Belakang)",
  kolase_gabungan: "Kolase Gabungan",
  kolase_detail: "Kolase Detail",
  kolase_warna: "Lineup Warna",
  kolase_pilihan: "Kolase Pilihan",
  detail: "Detail (lama)",
};

export const STATUS_LABELS: Record<GenerationSetStatus, string> = {
  queued: "Antre",
  processing: "Diproses",
  completed: "Selesai",
  partial: "Sebagian",
  failed: "Gagal",
};

export const STATUS_TONE: Record<GenerationSetStatus, "success" | "gold" | "danger" | "muted"> = {
  completed: "success",
  partial: "gold",
  processing: "gold",
  queued: "muted",
  failed: "danger",
};

const ROLE_ORDER = Object.keys(ROLE_LABELS);

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function generationLabel(gen: Pick<Generation, "image_role" | "variant_warna">): string {
  const base = roleLabel(gen.image_role);
  const isSeri = gen.image_role === "seri" || gen.image_role === "seri_angle";
  return isSeri && gen.variant_warna ? `${base} — ${gen.variant_warna}` : base;
}

export function displayLabel(set: Pick<GenerationSet, "product_kode" | "sampel_nomor">): string {
  return set.sampel_nomor ?? set.product_kode ?? "—";
}

export function sortGenerations(gens: Generation[]): Generation[] {
  const rank = (role: string) => {
    const i = ROLE_ORDER.indexOf(role);
    return i === -1 ? ROLE_ORDER.length : i;
  };
  return [...gens].sort(
    (a, b) => rank(a.image_role) - rank(b.image_role) || a.created_at.localeCompare(b.created_at),
  );
}

export function coverImage(set: GenerationSet): string | null {
  const utama = set.ai_generations.find((g) => g.image_role === "utama");
  return utama ? (utama.output_thumb_url ?? utama.output_image_url) : null;
}

export function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, "").trim();
}

export function totalPages(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRp(value: number | null): string {
  return value === null ? "—" : `Rp ${value.toLocaleString("id-ID")}`;
}
