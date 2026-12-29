import { buildImageEscPos } from "@deera/shared/lib/escposImage";
import type { LabelRow } from "./schema";

export const LABEL = { widthMm: 40, heightMm: 30, gapMm: 2, dotsPerMm: 8 };
export const LABEL_W = LABEL.widthMm * LABEL.dotsPerMm;
export const LABEL_H = LABEL.heightMm * LABEL.dotsPerMm;
export const MAX_COPIES = 999;

export type PrinterProtocol = "tspl" | "escpos";
export type EscposPaperWidth = "40" | "80";

export interface LabelBitmap {
  widthBytes: number;
  height: number;
  bytes: Uint8Array;
  whiteByte?: number;
}

export const PRINTER_PROTOCOLS: Record<PrinterProtocol, { label: string }> = {
  tspl: { label: "TSPL (printer label)" },
  escpos: { label: "ESC/POS (printer struk)" },
};
export const DEFAULT_PROTOCOL: PrinterProtocol = "tspl";

export const ESCPOS_PAPER_WIDTHS: Record<EscposPaperWidth, { label: string; dots: number }> = {
  40: { label: "40mm (mode Label)", dots: LABEL_W },
  80: { label: "80mm (mode Struk/Receipt)", dots: 576 },
};
export const DEFAULT_ESCPOS_PAPER_WIDTH: EscposPaperWidth = "40";

export function centerBitmapInWidth(bitmap: LabelBitmap, targetWidthDots: number): LabelBitmap {
  const targetWidthBytes = Math.ceil(targetWidthDots / 8);
  const { widthBytes, height, bytes, whiteByte = 0x00 } = bitmap;
  if (targetWidthBytes <= widthBytes) return bitmap;
  const padLeftBytes = Math.floor((targetWidthBytes - widthBytes) / 2);
  const out = new Uint8Array(targetWidthBytes * height).fill(whiteByte);
  for (let r = 0; r < height; r++) {
    out.set(
      bytes.subarray(r * widthBytes, (r + 1) * widthBytes),
      r * targetWidthBytes + padLeftBytes,
    );
  }
  return { widthBytes: targetWidthBytes, height, bytes: out, whiteByte };
}

const SITE = "https://deera.id";

export function labelText(
  kode: string | null | undefined,
  size: string | null | undefined,
): string {
  return `${String(kode ?? "").replace(/-/g, " ")} ${String(size ?? "")}`.trim().toUpperCase();
}

export function labelUrl(kode: string): string {
  return `${SITE}/q/${encodeURIComponent(kode)}`;
}

export function buildLabelRows(
  producedBySize: Record<string, number> | null | undefined,
): LabelRow[] {
  return Object.entries(producedBySize ?? {})
    .filter(([size]) => !!size)
    .map(([size, qty]) => ({ size, produced: Number(qty) || 0, qty: Number(qty) || 0 }));
}

export function clampCopies(raw: string | number): number {
  const n = parseInt(String(raw), 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, MAX_COPIES);
}

export function totalCopies(rows: LabelRow[]): number {
  return rows.reduce((s, r) => s + (r.qty || 0), 0);
}

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

export function buildLabelJob(bitmap: LabelBitmap, copies: number): Uint8Array {
  const { widthBytes, height, bytes } = bitmap;
  const head = ascii(
    `SIZE ${LABEL.widthMm} mm,${LABEL.heightMm} mm\r\nGAP ${LABEL.gapMm} mm,0 mm\r\nDIRECTION 0\r\nCLS\r\nBITMAP 0,0,${widthBytes},${height},0,`,
  );
  const tail = ascii(`\r\nPRINT 1,${copies}\r\n`);
  const out = new Uint8Array(head.length + bytes.length + tail.length);
  out.set(head, 0);
  out.set(bytes, head.length);
  out.set(tail, head.length + bytes.length);
  return out;
}

export function buildLabelJobEscPos(bitmap: LabelBitmap, copies: number): Uint8Array {
  const one: Uint8Array = buildImageEscPos(bitmap, { trim: false });
  return concatJobs(new Array(Math.max(0, copies)).fill(one));
}

export function concatJobs(jobs: Uint8Array[]): Uint8Array {
  const total = jobs.reduce((n, j) => n + j.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const j of jobs) {
    out.set(j, off);
    off += j.length;
  }
  return out;
}
