import { STORE_INFO } from "@deera/shared/lib/storeInfo";
import type { jsPDF } from "jspdf";
import qrcode from "qrcode-generator";
import markUrl from "./assets/label-mark.png";
import maryamUrl from "./assets/label-maryam.png";
import wordmarkUrl from "./assets/label-wordmark.png";
import type { Pengiriman } from "./schema";
import { fmtPhone, resolvePengirimMode } from "./utils";

type Rgb = [number, number, number];

export interface LabelImages {
  mark: Uint8Array;
  wordmark: Uint8Array;
  maryam: Uint8Array;
}

export type LabelResult = "saved" | "cancelled" | "press-again";

const PAGE_W = 100;
const PAGE_H = 150;
const LEFT = 6;
const RIGHT = 94;
const WIDTH = RIGHT - LEFT;
const PT = 72 / 25.4;

const GREEN: Rgb = [28, 70, 44];
const INK: Rgb = [26, 26, 26];
const BODY: Rgb = [38, 38, 38];
const SMALL: Rgb = [51, 51, 51];
const QR_FRAME: Rgb = [246, 247, 245];

const SENDER_PHONE = STORE_INFO.wa.replace(/^(\+62)(\d{3})(\d{3})/, "$1 $2 $3 ");
const QR_URL = "https://www.deera.id/catalog";
const ADDRESS_WIDTH = 80;
const ADDRESS_SIZE = 8.5;
const ADDRESS_LEADING = 4.2 / ADDRESS_SIZE;
const SMALLEST_ADDRESS = 4;

/** The PDF's built-in font only has Latin letters; anything else prints as garbage. */
function printable(text: string | null | undefined): string {
  return (text ?? "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7e\xa1-\xff]/g, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

function type(doc: jsPDF, style: "normal" | "bold" | "italic", size: number, color: Rgb) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function rule(doc: jsPDF, y: number, points: number, color: Rgb) {
  doc.setDrawColor(...color);
  doc.setLineWidth(points / PT);
  doc.line(LEFT, y, RIGHT, y);
}

/** jsPDF measures with kerning but prints without it, which shifts right-aligned text. */
function textWidth(doc: jsPDF, text: string): number {
  return (doc.getStringUnitWidth(text, { doKerning: false }) * doc.getFontSize()) / PT;
}

/** Lines of a name in bold: shrinks a little to stay on one line, then wraps. */
function fitName(doc: jsPDF, text: string, size: number) {
  doc.setFont("helvetica", "bold");
  let fitted = size;
  doc.setFontSize(fitted);
  while (textWidth(doc, text) > WIDTH && fitted > size * 0.75) {
    fitted -= 0.5;
    doc.setFontSize(fitted);
  }
  const lines = text ? (doc.splitTextToSize(text, WIDTH - 2) as string[]) : [];
  return { lines, size: fitted, leading: (fitted / PT) * 1.2 };
}

function drawQr(doc: jsPDF, x: number, y: number, size: number) {
  const qr = qrcode(0, "L");
  qr.addData(QR_URL);
  qr.make();
  const count = qr.getModuleCount();
  const module = size / count;
  doc.setFillColor(17, 17, 17);
  for (let row = 0; row < count; row += 1) {
    for (let start = 0; start < count; start += 1) {
      if (!qr.isDark(row, start)) continue;
      let end = start + 1;
      while (end < count && qr.isDark(row, end)) end += 1;
      doc.rect(x + start * module, y + row * module, (end - start) * module, module + 0.02, "F");
      start = end;
    }
  }
}

function drawHeader(doc: jsPDF, courier: string, accent: Rgb) {
  doc.setFillColor(...accent);
  doc.rect(0, 0, PAGE_W, 8, "F");
  type(doc, "bold", 8, [255, 255, 255]);
  doc.text("LABEL PENGIRIMAN", 5, 5.4);
  const room = PAGE_W - 5 - (5 + textWidth(doc, "LABEL PENGIRIMAN") + 4);
  doc.setFontSize(8 * Math.min(1, room / Math.max(textWidth(doc, courier), 1)));
  doc.text(courier, PAGE_W - 5 - textWidth(doc, courier), 5.4);
}

function drawCatalogInvite(doc: jsPDF) {
  doc.setFillColor(...QR_FRAME);
  doc.roundedRect(4.2, 105.2, 29.6, 29.6, 1.5, 1.5, "F");
  doc.setFillColor(255, 255, 255);
  doc.rect(6, 107, 26, 26, "F");
  drawQr(doc, 9.15, 110.15, 19.7);
  type(doc, "bold", 9.5, GREEN);
  doc.text("Scan untuk lihat", 39, 112);
  doc.text("katalog lainnya", 39, 117.2);
  type(doc, "normal", 8, SMALL);
  doc.text(STORE_INFO.website, 39, 124.2);
  doc.text(STORE_INFO.instagram, 39, 128.8);
  type(doc, "italic", 7.5, GREEN);
  const thanks = "Terima kasih telah berbelanja di Deera";
  doc.text(thanks, (PAGE_W - textWidth(doc, thanks)) / 2, 141);
}

export function drawLabel(doc: jsPDF, p: Pengiriman, images: LabelImages): jsPDF {
  const mode = resolvePengirimMode(p.nama_pengirim);
  const isDeera = mode === "DEERA";
  const accent = isDeera ? GREEN : INK;
  const senderPhone = isDeera ? SENDER_PHONE : "";
  const phone = printable(fmtPhone(p.no_telp_penerima));
  const address = printable(p.alamat);
  const receiver = fitName(doc, printable(p.nama_penerima).toUpperCase(), 13);
  const sender = fitName(
    doc,
    isDeera ? STORE_INFO.nama.toUpperCase() : printable(p.nama_pengirim).toUpperCase(),
    10.5,
  );

  let y = mode === "MANUAL" ? 18 : 41;
  const extraNames =
    Math.max(receiver.lines.length - 1, 0) * receiver.leading +
    Math.max(sender.lines.length - 1, 0) * sender.leading;
  const fixed = 6.5 + 6 + 5 + 6 + 5.5 + 4.5 + (phone ? 5.2 : 0) + (senderPhone ? 5 : 0);
  const room = (isDeera ? 103.5 : 143) - y - fixed - extraNames;

  let addressSize = ADDRESS_SIZE;
  let addressLines: string[] = [];
  doc.setFont("helvetica", "normal");
  for (; addressSize >= SMALLEST_ADDRESS; addressSize -= 0.5) {
    doc.setFontSize(addressSize);
    addressLines = address ? (doc.splitTextToSize(address, ADDRESS_WIDTH) as string[]) : [];
    if ((addressLines.length - 1) * addressSize * ADDRESS_LEADING <= room) break;
  }
  addressSize = Math.max(addressSize, SMALLEST_ADDRESS);

  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, PAGE_W, PAGE_H, "F");
  drawHeader(doc, printable(p.nama_ekspedisi).toUpperCase(), accent);

  if (isDeera) {
    doc.addImage(images.mark, "PNG", LEFT, 13, 9.5635, 14, "mark", "FAST");
    doc.addImage(images.wordmark, "PNG", 17.5635, 15.5, 25.6733, 9, "wordmark", "FAST");
    type(doc, "normal", 6.5, GREEN);
    doc.text(`${STORE_INFO.website}  |  ${STORE_INFO.instagram}`, LEFT, 31.5);
  }
  if (mode === "MARYAM") doc.addImage(images.maryam, "PNG", LEFT, 15, 62, 12.81, "maryam", "FAST");
  if (mode !== "MANUAL") rule(doc, 35, 0.8, accent);

  type(doc, "bold", 8.5, accent);
  doc.text("PENERIMA", LEFT, y);
  y += 6.5;
  type(doc, "bold", receiver.size, INK);
  receiver.lines.forEach((line, i) => {
    if (i > 0) y += receiver.leading;
    doc.text(line, LEFT, y);
  });
  type(doc, "normal", addressSize, BODY);
  addressLines.forEach((line, i) => {
    y += i === 0 ? 6 : addressSize * ADDRESS_LEADING;
    doc.text(line, LEFT, y);
  });
  if (phone) {
    y += addressLines.length ? 5.2 : 6;
    type(doc, "bold", 10, accent);
    doc.text(phone, LEFT, y);
  }
  y += 5;
  rule(doc, y, 0.6, accent);

  y += 6;
  type(doc, "bold", 8.5, accent);
  doc.text("PENGIRIM", LEFT, y);
  y += 5.5;
  type(doc, "bold", sender.size, INK);
  sender.lines.forEach((line, i) => {
    if (i > 0) y += sender.leading;
    doc.text(line, LEFT, y);
  });
  if (senderPhone) {
    y += 5;
    type(doc, "normal", 8.5, BODY);
    doc.text(senderPhone, LEFT, y);
  }
  y += 4.5;
  rule(doc, y, 0.6, accent);

  if (isDeera) {
    doc.saveGraphicsState();
    doc.setGState(doc.GState({ opacity: 0.05 }));
    doc.addImage(images.mark, "PNG", 78.5774, y + 4, 31.4226, 46, "mark", "FAST");
    doc.restoreGraphicsState();
    drawCatalogInvite(doc);
  }
  doc.setFillColor(...accent);
  doc.rect(0, PAGE_H - 3, PAGE_W, 3, "F");
  return doc;
}

async function loadImage(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

let toolsPromise: Promise<{ JsPDF: typeof jsPDF; images: LabelImages }> | null = null;

function loadTools() {
  toolsPromise ??= Promise.all([
    import("jspdf"),
    loadImage(markUrl),
    loadImage(wordmarkUrl),
    loadImage(maryamUrl),
  ])
    .then(([{ jsPDF: JsPDF }, mark, wordmark, maryam]) => ({
      JsPDF,
      images: { mark, wordmark, maryam },
    }))
    .catch((err) => {
      toolsPromise = null;
      throw err;
    });
  return toolsPromise;
}

/** An iPhone app opened from the home screen can't download; the share sheet saves or prints. */
function savesThroughShareSheet(file: File): boolean {
  const installedOnIos = (navigator as { standalone?: boolean }).standalone === true;
  return installedOnIos && !!navigator.canShare?.({ files: [file] });
}

export async function downloadLabel(p: Pengiriman): Promise<LabelResult> {
  const { JsPDF, images } = await loadTools();
  const doc = new JsPDF({
    unit: "mm",
    format: [PAGE_W, PAGE_H],
    compress: true,
    putOnlyUsedFonts: true,
  });
  drawLabel(doc, p, images);
  const fileName = `surat-jalan-${p.pengiriman_no}.pdf`;
  const file = new File([doc.output("blob")], fileName, { type: "application/pdf" });
  if (!savesThroughShareSheet(file)) {
    doc.save(fileName);
    return "saved";
  }
  try {
    await navigator.share({ files: [file] });
    return "saved";
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === "AbortError") return "cancelled";
    if (name === "NotAllowedError") return "press-again";
    throw err;
  }
}
