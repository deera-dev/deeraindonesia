import type {
  BahanItemFoto,
  HistoryEntryLike,
  ReorderUpdate,
  Sampel,
  TimelineEntry,
  ZonaCatatan,
  ZonaEntry,
} from "./schema";

export const fmtDate = (d: string | null | undefined): string =>
  d
    ? new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";

export const isWoSelesai = (s: Sampel | null | undefined): boolean =>
  s?.status === "approved" && !!s?.wo_selesai_at;

export const isSedangDibuat = (s: Sampel | null | undefined): boolean =>
  s?.status === "planning" && !!s?.wo_sampel_at;

export type RencanaTab = "sampel" | "siap" | "selesai" | "ditahan" | "rejected";

export function filterRencanaTab(sampels: Sampel[] | null | undefined, tab: RencanaTab): Sampel[] {
  const list = sampels ?? [];
  if (tab === "sampel") return list.filter((s) => s.status === "planning" || s.status === "draft");
  if (tab === "siap") return list.filter((s) => s.status === "approved" && !isWoSelesai(s));
  if (tab === "selesai") return list.filter(isWoSelesai);
  return list.filter((s) => s.status === tab);
}

export const MACET_HARI = 7;

export function stageSince(s: Sampel): string | null {
  if (isWoSelesai(s)) return s.wo_selesai_at ?? null;
  if (s.status === "approved") return s.approved_at ?? s.created_at ?? null;
  if (s.status === "draft" || isSedangDibuat(s)) return s.wo_sampel_at ?? s.created_at ?? null;
  return s.created_at ?? null;
}

export function ageDays(s: Sampel, now: Date = new Date()): number | null {
  const at = stageSince(s);
  if (!at) return null;
  const ms = now.getTime() - new Date(at).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.floor(ms / 86_400_000));
}

export function ageLabel(days: number | null): string | null {
  if (days == null) return null;
  return days === 0 ? "Hari ini" : `${days} hari`;
}

export function isMacet(s: Sampel, now: Date = new Date()): boolean {
  if (s.status === "rejected" || isWoSelesai(s)) return false;
  const d = ageDays(s, now);
  return d != null && d > MACET_HARI;
}

export type NextStepKey = "siap" | "mulai" | "jadi" | "nilai" | "wo" | "potong";

export function nextStep(s: Sampel): { key: NextStepKey; label: string } | null {
  if (s.status === "planning" && s.is_repeat) return { key: "siap", label: "Siap Potong" };
  if (s.status === "planning") {
    return isSedangDibuat(s)
      ? { key: "jadi", label: "Sampel Jadi" }
      : { key: "mulai", label: "Mulai" };
  }
  if (s.status === "draft") return { key: "nilai", label: "Nilai" };
  if (s.status === "ditahan") return { key: "nilai", label: "Nilai Ulang" };
  if (s.status === "approved" && !isWoSelesai(s)) {
    return (s.wo_sizes?.length ?? 0) > 0
      ? { key: "potong", label: "Mulai Potong" }
      : { key: "wo", label: "Buat WO" };
  }
  return null;
}

export function stageLabel(s: Sampel): string {
  if (isWoSelesai(s)) return "Selesai";
  if (s.status === "approved") return (s.wo_sizes?.length ?? 0) > 0 ? "WO dibuat" : "Siap potong";
  if (s.status === "draft") return "Perlu dinilai";
  if (s.status === "ditahan") return "Ditahan";
  if (s.status === "rejected") return "Ditolak";
  if (s.is_repeat) return "Produksi ulang";
  return isSedangDibuat(s) ? "Sedang dibuat" : "Rencana";
}

export function groupSampelTab(list: Sampel[]): {
  nilai: Sampel[];
  dibuat: Sampel[];
  rencana: Sampel[];
} {
  return {
    nilai: list.filter((s) => s.status === "draft"),
    dibuat: list.filter((s) => isSedangDibuat(s) && !s.is_repeat),
    rencana: sortPlanningQueue(list).filter((s) => !isSedangDibuat(s) || s.is_repeat),
  };
}

export function buildNomor(): string {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `SPL-${ymd}-${rand}`;
}

export function sortPlanningQueue(sampels: Sampel[] | null | undefined): Sampel[] {
  return (sampels ?? [])
    .filter((s) => s.status === "planning")
    .sort((a, b) => {
      const ua = a.urutan ?? Infinity;
      const ub = b.urutan ?? Infinity;
      if (ua !== ub) return ua - ub;
      return (a.created_at ?? "").localeCompare(b.created_at ?? "");
    });
}

export function nextPlanningUrutan(sampels: Sampel[] | null | undefined): number {
  const queue = sortPlanningQueue(sampels);
  if (queue.length === 0) return 0;
  const maxUrutan = Math.max(...queue.map((s) => s.urutan ?? -1));
  return maxUrutan + 1;
}

export function buildReorderUpdates(orderedIds: string[] | null | undefined): ReorderUpdate[] {
  return (orderedIds ?? []).map((id, urutan) => ({ id, urutan }));
}

export function sortWithPinnedFirst(sampels: Sampel[] | null | undefined): Sampel[] {
  return [...(sampels ?? [])].sort((a, b) => {
    const pa = a.pinned ? 1 : 0;
    const pb = b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return 0;
  });
}

export function formatDisplayName(nameOrEmail: string | null | undefined): string {
  if (!nameOrEmail) return "";
  const base = nameOrEmail.includes("@") ? nameOrEmail.split("@")[0]! : nameOrEmail;
  return base
    .split(/[.\s_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function buildTimeline<T extends HistoryEntryLike>(
  history: T[] | null | undefined,
): TimelineEntry<T>[] {
  return (history ?? [])
    .map((h) => ({ type: "history" as const, at: h.changed_at, raw: h }))
    .sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""));
}

export const MAX_WO_REF_FOTOS = 6;

function toPointers(text: string | null | undefined): string[] {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*·]+\s*/, "").trim())
    .filter(Boolean);
}

export function splitCatatanPoints(text: string | null | undefined): string[] {
  return String(text ?? "")
    .split(/\r?\n|,/)
    .map((l) => l.replace(/^\s*[-•*·]+\s*/, "").trim())
    .filter(Boolean);
}

export function listAllWoFotos(sampel: Sampel | null | undefined): string[] {
  const urls = [
    ...(sampel?.foto ?? []),
    ...(sampel?.model_foto ?? []),
    sampel?.bahan_foto,
    ...(sampel?.bahan_items ?? []).map((b) => b?.foto),
  ].filter((u): u is string => !!u);
  return [...new Set(urls)];
}

export interface WoNotesResult {
  text: string;
  refFotos: Array<{ label: string; url: string }>;
}

export function buildWoNotes(
  sampel: Sampel | null | undefined,
  {
    excludeUrls = [],
    selected = null,
    maxRefs = MAX_WO_REF_FOTOS,
  }: { excludeUrls?: string[]; selected?: string[] | null; maxRefs?: number } = {},
): WoNotesResult {
  const refFotos: Array<{ label: string; url: string }> = [];
  const labelFor = (url: string | null | undefined): string | null => {
    if (!url || excludeUrls.includes(url)) return null;
    if (selected && !selected.includes(url)) return null;
    const found = refFotos.find((r) => r.url === url);
    if (found) return found.label;
    if (refFotos.length >= maxRefs) return null;
    const label = String.fromCharCode(65 + refFotos.length);
    refFotos.push({ label, url });
    return label;
  };

  const bullets = [...toPointers(sampel?.perubahan)];
  for (const url of selected ?? []) labelFor(url);
  return { text: bullets.map((b) => `- ${b}`).join("\n"), refFotos };
}

export interface ProductLike {
  id: string;
  kode: string;
  nama?: string | null;
  image?: string | null;
  detail?: string[];
}

export function productFotos(product: ProductLike | null | undefined): string[] {
  return [product?.image, ...(product?.detail ?? [])].filter((f): f is string => !!f);
}

export function repeatCandidates(products: ProductLike[] | null | undefined): ProductLike[] {
  return (products ?? []).filter((p) => !!p.image);
}

export function buildRepeatPrefill(product: ProductLike): {
  nama: string;
  modelFotos: string[];
  repeat: { id: string; kode: string };
} {
  return {
    nama: `Repeat ${product.kode ?? String(product.nama ?? "").replace(/^repeat\s+/i, "")}`.trim(),
    modelFotos: productFotos(product).slice(0, 3),
    repeat: { id: product.id, kode: product.kode },
  };
}

export function repeatFotoFor(
  sampel: Sampel | null | undefined,
  products: ProductLike[] | null | undefined,
): string[] {
  const p = (products ?? []).find(
    (x) => x.id === sampel?.repeat_dari_id || x.kode === sampel?.repeat_dari_kode,
  );
  const foto = p ? productFotos(p) : [];
  return foto.length ? foto : (sampel?.model_foto ?? []);
}

export function buildPrintHtml(dataUrls: string | string[]): string {
  const list = Array.isArray(dataUrls) ? dataUrls : [dataUrls];
  const imgs = list
    .map(
      (src, i) => `<img id="${i === 0 ? "wo" : `wo${i}`}" src="${src}" alt="Work Order ${i + 1}">`,
    )
    .join("");
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>Work Order</title>' +
    "<style>@page{size:A4 portrait;margin:0}" +
    "html,body{margin:0;padding:0;background:#fff}" +
    "img{display:block;width:210mm;height:297mm;page-break-after:always;break-after:page}" +
    "img:last-child{page-break-after:auto;break-after:auto}</style></head>" +
    `<body>${imgs}</body></html>`
  );
}

export function printImageA4(dataUrls: string | string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    document.body.appendChild(iframe);
    const cleanup = () => setTimeout(() => iframe.remove(), 1000);
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(buildPrintHtml(dataUrls));
    doc.close();
    const imgs = Array.from(doc.images);
    let left = imgs.length;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      try {
        iframe.contentWindow!.focus();
        iframe.contentWindow!.print();
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        cleanup();
      }
    };
    imgs.forEach((im) => {
      if (im.complete && im.naturalWidth > 0) {
        left -= 1;
        if (left <= 0) go();
      } else {
        im.onload = () => {
          left -= 1;
          if (left <= 0) go();
        };
        im.onerror = () => {
          done = true;
          cleanup();
          reject(new Error("Gagal memuat gambar Work Order"));
        };
      }
    });
  });
}

export function distinctBahan(sampels: Sampel[] = []): string[] {
  const set = new Set<string>();
  for (const s of sampels ?? []) {
    for (const b of s?.bahan_items ?? []) {
      const n = (b?.nama_bahan ?? "").trim();
      if (n) set.add(n);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function filterByBahan(sampels: Sampel[] = [], bahan = ""): Sampel[] {
  if (!bahan) return sampels;
  return (sampels ?? []).filter((s) =>
    (s?.bahan_items ?? []).some((b: BahanItemFoto) => (b?.nama_bahan ?? "").trim() === bahan),
  );
}

export const WO_ZONA = [
  { key: "dada", label: "Dada" },
  { key: "bawah", label: "Bawah" },
  { key: "lengan", label: "Lengan" },
  { key: "tangan_depan", label: "Manset" },
  { key: "samping", label: "Samping" },
  { key: "belakang", label: "Belakang" },
  { key: "pundak", label: "Pundak" },
];

export const MOTIF_OPTIONS = [
  { key: "motif", label: "Motif" },
  { key: "polos", label: "Polos" },
];

export function emptyZonaCatatan(): ZonaCatatan {
  return Object.fromEntries(
    WO_ZONA.map((z) => [z.key, { catatan: "", crop: null, motif: null, aktif: true }]),
  );
}

export function isZonaAktif(entry: ZonaEntry | null | undefined): boolean {
  return entry?.aktif !== false;
}

export function zonaHasContent(zona: ZonaCatatan | null | undefined): boolean {
  return WO_ZONA.some((z) => {
    const entry = zona?.[z.key];
    if (!isZonaAktif(entry)) return false;
    return !!entry?.catatan?.trim() || !!entry?.crop || !!entry?.motif;
  });
}

export function photoGridDims(n: number): { cols: number; rows: number } {
  if (n <= 1) return { cols: 1, rows: 1 };
  if (n === 2) return { cols: 1, rows: 2 };
  if (n <= 4) return { cols: 2, rows: 2 };
  return { cols: 2, rows: 3 };
}
