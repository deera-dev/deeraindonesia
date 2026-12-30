import type {
  HistoryEntryLike,
  Sampel,
  SampelProduksi,
  TimelineEntry,
  ZonaCatatan,
  ZonaCrop,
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

export type StageKey = "rencana" | "sampel" | "siap" | "potong";

export const STAGES: Array<{ key: StageKey; label: string; tile: string }> = [
  { key: "rencana", label: "Rencana", tile: "bg-aurum-lilac" },
  { key: "sampel", label: "Sampel", tile: "bg-aurum-sky" },
  { key: "siap", label: "Siap potong", tile: "bg-aurum-lime" },
  { key: "potong", label: "Dipotong", tile: "bg-aurum-peach" },
];

export function stageOf(s: Sampel): StageKey | null {
  if (s.status === "rejected") return null;
  if (s.status === "approved") return isWoSelesai(s) ? "potong" : "siap";
  if (s.status === "planning") return isSedangDibuat(s) ? "sampel" : "rencana";
  return "sampel";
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

export type NextStepKey = "siap" | "mulai" | "jadi" | "nilai" | "potong";

export function nextStep(s: Sampel): { key: NextStepKey; label: string } | null {
  if (s.status === "planning") {
    if (isSedangDibuat(s)) return { key: "jadi", label: "Sampel jadi" };
    return s.is_repeat
      ? { key: "siap", label: "Siap potong" }
      : { key: "mulai", label: "Mulai sampel" };
  }
  if (s.status === "draft" || s.status === "ditahan") return { key: "nilai", label: "Nilai" };
  if (s.status === "approved" && !isWoSelesai(s)) return { key: "potong", label: "Potong" };
  return null;
}

export function stageNote(s: Sampel): string {
  if (isWoSelesai(s)) return "Sudah dipotong";
  if (s.status === "approved") return "Tinggal dipotong";
  if (s.status === "draft") return "Sampel jadi, belum dinilai";
  if (s.status === "ditahan") return "Ditahan dulu";
  if (s.status === "rejected") return "Ditolak";
  return isSedangDibuat(s) ? "Sampel lagi dijahit" : "Belum mulai";
}

export function needsAction(s: Sampel, now: Date = new Date()): boolean {
  return s.status === "draft" || stageOf(s) === "siap" || isMacet(s, now);
}

function lastMoved(s: Sampel): number {
  const dates = [s.created_at, s.wo_sampel_at, s.approved_at, s.wo_selesai_at];
  return Math.max(...dates.map((d) => new Date(d ?? 0).getTime() || 0));
}

export function sortPlans(list: Sampel[]): Sampel[] {
  return [...list].sort(
    (a, b) => Number(!!b.pinned) - Number(!!a.pinned) || lastMoved(b) - lastMoved(a),
  );
}

export function searchPlans(list: Sampel[], query: string): Sampel[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((s) =>
    [
      s.nama,
      s.nomor,
      s.kode_produk,
      s.repeat_dari_kode,
      ...(s.bahan_items ?? []).map((b) => b?.nama_bahan),
    ].some((v) => (v ?? "").toLowerCase().includes(q)),
  );
}

export function planTitle(s: Sampel): string {
  return s.kode_produk || s.nama || s.nomor;
}

export function planLabel(bahan: string | null | undefined, repeatKode?: string | null): string {
  if (repeatKode) return `Ulang ${repeatKode}`;
  return bahan?.trim() || "Model baru";
}

export function planFotos(s: Sampel): string[] {
  const refs = [
    ...(s.model_foto ?? []),
    s.bahan_foto,
    ...(s.bahan_items ?? []).map((b) => b?.foto),
  ];
  return [...new Set([...(s.foto ?? []), ...refs].filter((u): u is string => !!u))];
}

export function buildNomor(): string {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `SPL-${ymd}-${rand}`;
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
  image?: string | null;
  detail?: string[];
}

export function productFotos(product: ProductLike | null | undefined): string[] {
  return [product?.image, ...(product?.detail ?? [])].filter((f): f is string => !!f);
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

export function markedZones(zona: ZonaCatatan | null | undefined): string[] {
  return WO_ZONA.filter((z) => {
    const e = zona?.[z.key];
    return !!e && e.aktif !== false && !!(e.catatan?.trim() || e.crop || e.motif);
  }).map((z) => z.key);
}

export function onlyMarked(zona: ZonaCatatan | null | undefined): ZonaCatatan {
  const keys = markedZones(zona);
  return Object.fromEntries(keys.map((k) => [k, zona![k]!]));
}

const CROP_WIDTH = 0.42;
const CROP_RATIO = 6 / 5;

export function cropAround(url: string, x: number, y: number, aspect: number): ZonaCrop {
  const width = CROP_WIDTH;
  const height = Math.min(1, width * (aspect > 0 ? aspect : 0.75) * CROP_RATIO);
  const place = (center: number, size: number) =>
    Math.min(1 - size, Math.max(0, center - size / 2));
  return { url, x: place(x, width), y: place(y, height), width, height };
}

export function modelNotes(sampels: Sampel[], kode: string): ZonaCatatan {
  const source = sampels
    .filter((s) => s.kode_produk === kode && markedZones(s.wo_catatan_zona).length > 0)
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0];
  return onlyMarked(source?.wo_catatan_zona);
}

export function suggestKode(
  products: Array<{ kode: string; bahan?: string | null }>,
  bahan: string | null | undefined,
): { angka: string; huruf: string } {
  const parts = products.map((p) => ({
    angka: Number(p.kode.match(/^D-(\d+)-/i)?.[1]) || 0,
    huruf: p.kode.match(/^D-\d+-([A-Z]+)$/i)?.[1]?.toUpperCase() ?? "",
    bahan: (p.bahan ?? "").trim().toLowerCase(),
  }));
  const max = Math.max(0, ...parts.map((p) => p.angka).filter((n) => n < 10000));
  const name = (bahan ?? "").trim().toLowerCase();
  const same = name ? parts.filter((p) => p.huruf && p.bahan === name) : [];
  return { angka: String(max + 1), huruf: same[same.length - 1]?.huruf ?? "" };
}

export function splitWarna(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,;\n]/)
        .map((w) => w.trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

export type QtyMap = Record<string, Record<string, string>>;

export function qtyTotal(qty: QtyMap, sizes: string[], warna: string[]): number {
  return sizes.reduce(
    (sum, size) => sum + warna.reduce((n, w) => n + (Number(qty[size]?.[w]) || 0), 0),
    0,
  );
}

const tgl = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    : null;

export interface JejakItem {
  label: string;
  sub: string | null;
  done: boolean;
}

export function buildJejak(s: Sampel, produksi?: SampelProduksi | null): JejakItem[] {
  const who = (v?: string | null) => (v ? formatDisplayName(v) : null);
  const join = (...p: Array<string | null | undefined>) => p.filter(Boolean).join(" · ") || null;
  const approved = s.status === "approved";
  const items: JejakItem[] = [
    { label: "Rencana dibuat", sub: join(tgl(s.created_at), who(s.created_by)), done: true },
  ];
  if (!s.is_repeat) {
    items.push({
      label: "Sampel mulai dibuat",
      sub: tgl(s.wo_sampel_at),
      done: !!s.wo_sampel_at,
    });
    items.push({
      label: "Sampel jadi",
      sub: null,
      done: s.status === "draft" || s.status === "ditahan" || approved || s.status === "rejected",
    });
  }
  if (s.status === "rejected") {
    items.push({ label: "Ditolak", sub: s.rejection_note ?? null, done: true });
    return items;
  }
  if (s.status === "ditahan") {
    items.push({ label: "Ditahan", sub: s.ditahan_note ?? null, done: true });
    return items;
  }
  items.push({
    label: s.is_repeat ? "Produksi ulang disetujui" : "Disetujui",
    sub: approved ? join(tgl(s.approved_at), who(s.approved_by)) : null,
    done: approved,
  });
  items.push({
    label: "Work Order dibuat",
    sub: (s.wo_sizes?.length ?? 0) > 0 ? (s.wo_sizes ?? []).join(", ") : null,
    done: approved && (s.wo_sizes?.length ?? 0) > 0,
  });
  const batches = produksi?.batches ?? [];
  const pcs = batches.reduce((n, b) => n + (Number(b.total_kain) || 0), 0);
  items.push({
    label: "Dipotong",
    sub: batches.length
      ? `${batches.map((b) => b.batch_no).join(", ")} · ${pcs} pcs`
      : tgl(s.wo_selesai_at),
    done: batches.length > 0 || isWoSelesai(s),
  });
  const j = produksi?.jahit;
  if (j && j.total > 0) {
    const sudah = j.disetor + j.selesai;
    items.push({
      label: `Jahit ${sudah} / ${j.total} pcs`,
      sub: j.diCmt > 0 ? `${j.diCmt} pcs di vendor CMT` : null,
      done: sudah >= j.total,
    });
  }
  return items;
}
