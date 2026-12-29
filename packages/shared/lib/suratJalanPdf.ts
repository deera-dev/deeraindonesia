import type { jsPDF } from "jspdf";
import markUrl from "../assets/surat-jalan-mark.png";
import wordUrl from "../assets/surat-jalan-wordmark.png";
import { STORE_INFO } from "./storeInfo";

type Rgb = [number, number, number];
type Doc = jsPDF;

export type SuratJalanTone = "pending" | "approved" | "rejected" | "";

export interface SuratJalanColumn {
  key: string;
  label: string;
  w: number;
  align?: "left" | "right" | "center";
  style?: "normal" | "bold" | "muted";
  totalLabel?: boolean;
  check?: boolean;
}

export type SuratJalanRow =
  | { group: string; right?: string; extra?: Record<string, string>; cells?: undefined }
  | {
      group?: undefined;
      right?: undefined;
      extra?: undefined;
      cells: Record<string, string | number>;
    };

export interface SuratJalanSummaryLine {
  label: string;
  value: string;
  tone?: "minus" | "strong";
}

export interface SuratJalanBox {
  title: string;
  lines: (string | [string, string] | null | undefined | false)[];
}

export interface SuratJalanSpec {
  no: string;
  title?: string;
  subtitle?: string;
  badge?: { label: string; tone: string } | null;
  boxes: SuratJalanBox[];
  note?: { title: string; text: string } | null;
  columns: SuratJalanColumn[];
  qtyKey: string;
  rows: SuratJalanRow[];
  total: { label: string; value: string };
  summary?: SuratJalanSummaryLine[];
  footnotes?: string[];
  stamp?: string;
  remark?: string;
  signatures: { title: string; name?: string; sub?: string }[];
}

interface Logo {
  dataUrl: string;
  width: number;
  height: number;
}

interface Logos {
  mark: Logo | null;
  word: Logo | null;
}

type Col = SuratJalanColumn & { x: number; align: "left" | "right" | "center"; style: string };

const PAGE_W = 210;
const PAGE_H = 297;
const M = 15;
const RIGHT = PAGE_W - M;
const W = RIGHT - M;
const ROW_H = 8;
const BOTTOM = PAGE_H - 24;
const SIGN_H = 60;

const GREEN: Rgb = [26, 71, 42];
const GOLD: Rgb = [168, 146, 90];
const TINT: Rgb = [237, 243, 238];
const ZEBRA: Rgb = [248, 250, 248];
const LINE: Rgb = [214, 220, 215];
const MUTED: Rgb = [110, 110, 110];
const INK: Rgb = [26, 26, 26];
const MINUS: Rgb = [180, 83, 9];
const WHITE: Rgb = [255, 255, 255];

const BADGE: Record<string, { fill: Rgb; text: Rgb }> = {
  pending: { fill: [255, 248, 230], text: [122, 92, 30] },
  approved: { fill: [232, 245, 233], text: [27, 94, 32] },
  rejected: { fill: [255, 235, 238], text: [183, 28, 28] },
};

export const SURAT_JALAN_GREEN = "#1A472A";

export const SURAT_JALAN_LOGOS = {
  mark: { src: markUrl, width: 171, height: 240 },
  word: { src: wordUrl, width: 720, height: 262 },
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function loadLogo({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}): Promise<Logo | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return { dataUrl: await blobToDataUrl(await res.blob()), width, height };
  } catch {
    return null;
  }
}

export async function loadSuratJalanLogos(): Promise<Logos> {
  const [mark, word] = await Promise.all([
    loadLogo(SURAT_JALAN_LOGOS.mark),
    loadLogo(SURAT_JALAN_LOGOS.word),
  ]);
  return { mark, word };
}

function setColor(doc: Doc, kind: "fill" | "draw" | "text", rgb: Rgb) {
  if (kind === "fill") doc.setFillColor(...rgb);
  else if (kind === "draw") doc.setDrawColor(...rgb);
  else doc.setTextColor(...rgb);
}

function font(doc: Doc, style: string, size: number, rgb: Rgb = INK) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  setColor(doc, "text", rgb);
}

function layoutColumns(columns: SuratJalanColumn[]): Col[] {
  let x = M;
  return columns.map((c) => {
    const col: Col = { align: "left", style: "normal", ...c, x };
    x += c.w;
    return col;
  });
}

function cellText(doc: Doc, col: Col, text: string, y: number) {
  if (col.align === "right") doc.text(text, col.x + col.w - 3, y, { align: "right" });
  else if (col.align === "center") doc.text(text, col.x + col.w / 2, y, { align: "center" });
  else doc.text(text, col.x + 3, y);
}

function drawBrand(doc: Doc, logos: Logos | null) {
  let x = M;
  if (logos?.mark) {
    const w = (20 * logos.mark.width) / logos.mark.height;
    doc.addImage(logos.mark.dataUrl, "PNG", x, 12, w, 20);
    x += w + 4;
  }
  if (logos?.word) {
    const w = (13 * logos.word.width) / logos.word.height;
    doc.addImage(logos.word.dataUrl, "PNG", x, 15.5, w, 13);
    return;
  }
  font(doc, "bold", 20, GREEN);
  doc.text("DEERA", x, 23);
  font(doc, "normal", 8, MUTED);
  doc.text(STORE_INFO.tagline ?? "", x, 28);
}

export function fitText(doc: Doc, text: string, maxW: number, minSize: number): string {
  let size = doc.getFontSize();
  while (doc.getTextWidth(text) > maxW && size > minSize) {
    size -= 0.5;
    doc.setFontSize(size);
  }
  if (doc.getTextWidth(text) <= maxW) return text;
  let cut = text;
  while (cut.length > 1 && doc.getTextWidth(`${cut}…`) > maxW) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function infoBox(doc: Doc, x: number, y: number, w: number, box: SuratJalanBox) {
  setColor(doc, "draw", LINE);
  doc.setLineWidth(0.3);
  doc.rect(x, y, w, 30, "S");
  setColor(doc, "fill", TINT);
  doc.rect(x, y, w, 7, "F");
  font(doc, "bold", 8, GREEN);
  doc.text(box.title, x + 4, y + 4.8);
  let ly = y + 13.5;
  box.lines
    .filter((l): l is string | [string, string] => !!l)
    .forEach((line, i) => {
      if (Array.isArray(line)) {
        font(doc, "normal", 9, MUTED);
        doc.text(line[0], x + 4, ly);
        font(doc, "bold", 9, INK);
        doc.text(line[1], x + w - 4, ly, { align: "right" });
        ly += 5.5;
        return;
      }
      font(doc, i === 0 ? "bold" : "normal", i === 0 ? 13 : 9, i === 0 ? INK : MUTED);
      doc.text(fitText(doc, line, w - 8, 9), x + 4, ly);
      ly += i === 0 ? 6.5 : 5;
    });
}

function drawHeader(doc: Doc, spec: SuratJalanSpec, logos: Logos | null): number {
  drawBrand(doc, logos);
  font(doc, "bold", 22, GREEN);
  doc.text(spec.title ?? "SURAT JALAN", RIGHT, 22, { align: "right" });
  font(doc, "normal", 9, MUTED);
  doc.text(spec.subtitle ?? "Delivery Order", RIGHT, 28, { align: "right" });

  setColor(doc, "draw", GREEN);
  doc.setLineWidth(0.8);
  doc.line(M, 37, RIGHT, 37);
  setColor(doc, "draw", GOLD);
  doc.setLineWidth(0.4);
  doc.line(M, 38.4, RIGHT, 38.4);

  let y = 44;
  if (spec.badge) {
    const tone = BADGE[spec.badge.tone] ?? { fill: TINT, text: GREEN };
    setColor(doc, "fill", tone.fill);
    doc.rect(M, y, W, 7, "F");
    font(doc, "bold", 9, tone.text);
    doc.text(spec.badge.label, PAGE_W / 2, y + 4.8, { align: "center" });
    y += 11;
  }

  const n = spec.boxes.length;
  const bw = (W - 6 * (n - 1)) / n;
  spec.boxes.forEach((box, i) => infoBox(doc, M + i * (bw + 6), y, bw, box));
  y += 36;

  if (spec.note) {
    const lines: string[] = doc.splitTextToSize(spec.note.text, W - 8);
    const h = 9 + lines.length * 4.5;
    setColor(doc, "fill", ZEBRA);
    doc.rect(M, y, W, h, "F");
    setColor(doc, "fill", GOLD);
    doc.rect(M, y, 1, h, "F");
    font(doc, "bold", 8, GREEN);
    doc.text(spec.note.title, M + 4, y + 5);
    font(doc, "normal", 9, INK);
    doc.text(lines, M + 4, y + 10);
    y += h + 5;
  }
  return y;
}

function drawTableHead(doc: Doc, cols: Col[], y: number): number {
  setColor(doc, "fill", GREEN);
  doc.rect(M, y, W, ROW_H, "F");
  font(doc, "bold", 9, WHITE);
  for (const col of cols) cellText(doc, col, col.label, y + 5.4);
  return y + ROW_H;
}

function drawGroupRow(
  doc: Doc,
  cols: Col[],
  qtyCol: Col | undefined,
  row: { group: string; right?: string; extra?: Record<string, string> },
  y: number,
): number {
  setColor(doc, "fill", TINT);
  doc.rect(M, y, W, ROW_H, "F");
  font(doc, "bold", 10.5, GREEN);
  doc.text(row.group, M + 3, y + 5.4);
  font(doc, "bold", 9.5, GREEN);
  if (row.right && qtyCol) cellText(doc, qtyCol, row.right, y + 5.4);
  for (const col of cols) {
    const text = row.extra?.[col.key];
    if (text) cellText(doc, col, text, y + 5.4);
  }
  return y + ROW_H;
}

function drawRow(
  doc: Doc,
  cols: Col[],
  row: { cells: Record<string, string | number> },
  zebra: boolean,
  y: number,
): number {
  if (zebra) {
    setColor(doc, "fill", ZEBRA);
    doc.rect(M, y, W, ROW_H, "F");
  }
  for (const col of cols) {
    if (col.check) {
      setColor(doc, "draw", MUTED);
      doc.setLineWidth(0.3);
      doc.rect(col.x + col.w / 2 - 2, y + 2, 4, 4, "S");
      continue;
    }
    if (col.style === "bold") font(doc, "bold", 10.5, INK);
    else if (col.style === "muted") font(doc, "normal", 10, MUTED);
    else font(doc, "normal", 10, INK);
    cellText(doc, col, String(row.cells[col.key] ?? ""), y + 5.4);
  }
  setColor(doc, "draw", LINE);
  doc.setLineWidth(0.2);
  doc.line(M, y + ROW_H, RIGHT, y + ROW_H);
  return y + ROW_H;
}

function drawTotal(doc: Doc, spec: SuratJalanSpec, cols: Col[], qtyCol: Col, y: number): number {
  setColor(doc, "fill", TINT);
  doc.rect(M, y, W, 10, "F");
  setColor(doc, "draw", GREEN);
  doc.setLineWidth(0.6);
  doc.line(M, y, RIGHT, y);
  const labelCol = cols.find((c) => c.totalLabel) ?? qtyCol;
  font(doc, "bold", 10, GREEN);
  doc.text(spec.total.label, labelCol.x + 3, y + 6.5);
  font(doc, "bold", 12, GREEN);
  doc.text(spec.total.value, qtyCol.x + qtyCol.w - 3, y + 6.8, { align: "right" });
  y += 10;
  for (const line of spec.summary ?? []) {
    const strong = line.tone === "strong";
    if (strong) {
      setColor(doc, "fill", GREEN);
      doc.rect(M, y, W, 10, "F");
    } else {
      setColor(doc, "draw", LINE);
      doc.setLineWidth(0.2);
      doc.line(M, y + 8, RIGHT, y + 8);
    }
    const ty = y + (strong ? 6.6 : 5.4);
    const rgb = strong ? WHITE : line.tone === "minus" ? MINUS : INK;
    font(doc, strong ? "bold" : "normal", strong ? 10.5 : 10, rgb);
    doc.text(line.label, labelCol.x + 3, ty);
    font(doc, "bold", strong ? 12 : 10, rgb);
    doc.text(line.value, qtyCol.x + qtyCol.w - 3, ty, { align: "right" });
    y += strong ? 10 : 8;
  }
  y += 7;
  for (const line of spec.footnotes ?? []) {
    font(doc, "normal", 9, MUTED);
    doc.text(line, M, y);
    y += 5;
  }
  if (spec.footnotes?.length) y += 1;
  for (const line of [spec.stamp, spec.remark].filter((l): l is string => !!l)) {
    font(doc, line === spec.stamp ? "bold" : "italic", 9, line === spec.stamp ? GREEN : MUTED);
    doc.text(line, M, y);
    y += 6;
  }
  return y + 5;
}

function drawSignatures(doc: Doc, signatures: SuratJalanSpec["signatures"], y: number) {
  const slots = Math.max(signatures.length, 2);
  const slot = W / slots;
  const first = slots - signatures.length;
  signatures.forEach((s, i) => {
    const cx = M + slot * (first + i) + slot / 2;
    font(doc, "normal", 10, MUTED);
    doc.text(s.title, cx, y, { align: "center" });
    setColor(doc, "draw", INK);
    doc.setLineWidth(0.3);
    doc.line(cx - 28, y + 26, cx + 28, y + 26);
    font(doc, "bold", 10, INK);
    doc.text(s.name || "(..............................)", cx, y + 31, { align: "center" });
    if (s.sub) {
      font(doc, "normal", 8, MUTED);
      doc.text(s.sub, cx, y + 35.5, { align: "center" });
    }
  });
}

function drawFooters(doc: Doc, no: string) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    setColor(doc, "draw", GREEN);
    doc.setLineWidth(0.5);
    doc.line(M, PAGE_H - 15, RIGHT, PAGE_H - 15);
    font(doc, "normal", 8, MUTED);
    doc.text(
      `${STORE_INFO.nama} · ${STORE_INFO.website} · ${STORE_INFO.instagram} · WA ${STORE_INFO.wa}`,
      M,
      PAGE_H - 10,
    );
    doc.text(`${no} · Halaman ${i} dari ${pages}`, RIGHT, PAGE_H - 10, { align: "right" });
  }
  setColor(doc, "text", INK);
}

export function drawSuratJalanDoc(doc: Doc, spec: SuratJalanSpec, logos: Logos | null): Doc {
  const cols = layoutColumns(spec.columns);
  const qtyCol = (cols.find((c) => c.key === spec.qtyKey) ?? cols[cols.length - 1]) as Col;
  let y = drawTableHead(doc, cols, drawHeader(doc, spec, logos));
  let stripe = 0;
  for (const row of spec.rows) {
    const need = row.group !== undefined ? ROW_H * 2 : ROW_H;
    if (y + need > BOTTOM) {
      doc.addPage();
      y = drawTableHead(doc, cols, M + 5);
    }
    if (row.group !== undefined) {
      y = drawGroupRow(doc, cols, qtyCol, row, y);
      stripe = 0;
    } else {
      stripe += 1;
      y = drawRow(
        doc,
        cols,
        row as { cells: Record<string, string | number> },
        stripe % 2 === 0,
        y,
      );
    }
  }
  const extra =
    (spec.stamp ? 6 : 0) +
    (spec.remark ? 6 : 0) +
    (spec.summary ?? []).reduce((s, l) => s + (l.tone === "strong" ? 10 : 8), 0) +
    (spec.footnotes?.length ? spec.footnotes.length * 5 + 1 : 0);
  if (y + SIGN_H + extra > BOTTOM) {
    doc.addPage();
    y = M + 5;
  }
  drawSignatures(doc, spec.signatures, drawTotal(doc, spec, cols, qtyCol, y));
  drawFooters(doc, spec.no);
  return doc;
}

export async function createSuratJalanPdf(spec: SuratJalanSpec): Promise<Doc> {
  const [{ jsPDF: JsPDF }, logos] = await Promise.all([import("jspdf"), loadSuratJalanLogos()]);
  const doc = new JsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  return drawSuratJalanDoc(doc, spec, logos);
}

export async function downloadSuratJalanPdf(spec: SuratJalanSpec, fileName: string) {
  const doc = await createSuratJalanPdf(spec);
  doc.save(fileName);
  return "downloaded";
}

export async function shareSuratJalanPdf(
  spec: SuratJalanSpec,
  fileName: string,
  text?: string,
  title = `Surat Jalan ${spec.no}`,
) {
  const doc = await createSuratJalanPdf(spec);
  const file = new File([doc.output("blob")], fileName, { type: "application/pdf" });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return "shared";
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return "aborted";
      throw err;
    }
  }
  doc.save(fileName);
  return "downloaded";
}
