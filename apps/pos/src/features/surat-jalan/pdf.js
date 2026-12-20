import { STORE_INFO } from "@deera/shared/lib/storeInfo";

const PAGE_W = 210;
const PAGE_H = 297;
const M = 15;
const RIGHT = PAGE_W - M;
const W = RIGHT - M;
const ROW_H = 8;
const BOTTOM = PAGE_H - 24;
const SIGN_H = 58;

const GREEN = [26, 71, 42];
const GOLD = [168, 146, 90];
const TINT = [237, 243, 238];
const ZEBRA = [248, 250, 248];
const LINE = [214, 220, 215];
const MUTED = [110, 110, 110];
const INK = [26, 26, 26];

const COLS = [
  { label: "NO", x: M, w: 14, align: "center" },
  { label: "KODE BARANG", x: M + 14, w: 84, align: "left" },
  { label: "UKURAN", x: M + 98, w: 40, align: "left" },
  { label: "JUMLAH", x: M + 138, w: 28, align: "right" },
  { label: "CEK", x: M + 166, w: 14, align: "center" },
];

function color(doc, kind, rgb) {
  if (kind === "fill") doc.setFillColor(...rgb);
  else if (kind === "draw") doc.setDrawColor(...rgb);
  else doc.setTextColor(...rgb);
}

function font(doc, style, size, rgb = INK) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  color(doc, "text", rgb);
}

function cellText(doc, col, text, y) {
  if (col.align === "right") doc.text(text, col.x + col.w - 3, y, { align: "right" });
  else if (col.align === "center") doc.text(text, col.x + col.w / 2, y, { align: "center" });
  else doc.text(text, col.x + 3, y);
}

function drawBrand(doc, logos, y) {
  let x = M;
  if (logos?.mark) {
    const h = 20;
    const w = (h * logos.mark.width) / logos.mark.height;
    doc.addImage(logos.mark.dataUrl, "PNG", x, y, w, h);
    x += w + 4;
  }
  if (logos?.word) {
    const h = 13;
    const w = (h * logos.word.width) / logos.word.height;
    doc.addImage(logos.word.dataUrl, "PNG", x, y + 3.5, w, h);
    return;
  }
  font(doc, "bold", 20, GREEN);
  doc.text("DEERA", x, y + 11);
  font(doc, "normal", 8, MUTED);
  doc.text(STORE_INFO.tagline, x, y + 16);
}

function infoBox(doc, x, y, w, title, lines) {
  const h = 30;
  color(doc, "draw", LINE);
  doc.setLineWidth(0.3);
  doc.rect(x, y, w, h, "S");
  color(doc, "fill", TINT);
  doc.rect(x, y, w, 7, "F");
  font(doc, "bold", 8, GREEN);
  doc.text(title, x + 4, y + 4.8);
  let ly = y + 13.5;
  for (const [i, line] of lines.entries()) {
    if (!line) continue;
    if (Array.isArray(line)) {
      font(doc, "normal", 9, MUTED);
      doc.text(line[0], x + 4, ly);
      font(doc, "bold", 9, INK);
      doc.text(line[1], x + w - 4, ly, { align: "right" });
      ly += 5.5;
    } else {
      font(doc, i === 0 ? "bold" : "normal", i === 0 ? 13 : 10, INK);
      doc.text(line, x + 4, ly);
      ly += i === 0 ? 6.5 : 5.5;
    }
  }
}

function drawHeader(doc, data, logos) {
  drawBrand(doc, logos, 12);
  font(doc, "bold", 22, GREEN);
  doc.text("SURAT JALAN", RIGHT, 22, { align: "right" });
  font(doc, "normal", 9, MUTED);
  doc.text("Delivery Order", RIGHT, 28, { align: "right" });

  color(doc, "draw", GREEN);
  doc.setLineWidth(0.8);
  doc.line(M, 37, RIGHT, 37);
  color(doc, "draw", GOLD);
  doc.setLineWidth(0.4);
  doc.line(M, 38.4, RIGHT, 38.4);

  const half = (W - 6) / 2;
  infoBox(doc, M, 44, half, "KEPADA", [data.buyer || "-", data.hp]);
  infoBox(doc, M + half + 6, 44, half, "DETAIL PENGIRIMAN", [
    ["No. Surat Jalan", data.no],
    ["Tanggal", data.tanggal],
    data.lokasi ? ["Dikirim dari", data.lokasi] : null,
  ]);
  return 82;
}

function drawTableHead(doc, y) {
  color(doc, "fill", GREEN);
  doc.rect(M, y, W, ROW_H, "F");
  font(doc, "bold", 9, [255, 255, 255]);
  for (const col of COLS) cellText(doc, col, col.label, y + 5.4);
  return y + ROW_H;
}

function drawRow(doc, row, y) {
  if (row.no % 2 === 0) {
    color(doc, "fill", ZEBRA);
    doc.rect(M, y, W, ROW_H, "F");
  }
  font(doc, "normal", 10, MUTED);
  cellText(doc, COLS[0], String(row.no), y + 5.4);
  font(doc, "bold", 10.5, INK);
  cellText(doc, COLS[1], row.kode, y + 5.4);
  font(doc, "normal", 10, INK);
  cellText(doc, COLS[2], row.size || "-", y + 5.4);
  font(doc, "bold", 10.5, INK);
  cellText(doc, COLS[3], `${row.qty} pcs`, y + 5.4);
  const box = COLS[4];
  color(doc, "draw", MUTED);
  doc.setLineWidth(0.3);
  doc.rect(box.x + box.w / 2 - 2, y + 2, 4, 4, "S");
  color(doc, "draw", LINE);
  doc.setLineWidth(0.2);
  doc.line(M, y + ROW_H, RIGHT, y + ROW_H);
  return y + ROW_H;
}

function drawTotal(doc, data, y) {
  color(doc, "fill", TINT);
  doc.rect(M, y, W, 10, "F");
  color(doc, "draw", GREEN);
  doc.setLineWidth(0.6);
  doc.line(M, y, RIGHT, y);
  font(doc, "bold", 10, GREEN);
  doc.text(`TOTAL (${data.rows.length} item)`, COLS[1].x + 3, y + 6.5);
  font(doc, "bold", 12, GREEN);
  doc.text(`${data.total} pcs`, COLS[3].x + COLS[3].w - 3, y + 6.8, { align: "right" });
  font(doc, "italic", 9, MUTED);
  doc.text("Mohon periksa dan cocokkan barang dengan daftar ini saat diterima.", M, y + 17);
  return y + 26;
}

function drawSignatures(doc, data, y) {
  const cols = [
    { x: 50, title: "Penerima", name: "(..............................)" },
    { x: 160, title: "Hormat kami", name: data.staff || STORE_INFO.nama, sub: data.staff ? STORE_INFO.nama : "" },
  ];
  for (const c of cols) {
    font(doc, "normal", 10, MUTED);
    doc.text(c.title, c.x, y, { align: "center" });
    color(doc, "draw", INK);
    doc.setLineWidth(0.3);
    doc.line(c.x - 28, y + 26, c.x + 28, y + 26);
    font(doc, "bold", 10, INK);
    doc.text(c.name, c.x, y + 31, { align: "center" });
    if (c.sub) {
      font(doc, "normal", 8, MUTED);
      doc.text(c.sub, c.x, y + 35.5, { align: "center" });
    }
  }
}

function drawFooters(doc, no) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    color(doc, "draw", GREEN);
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
  color(doc, "text", INK);
}

export function drawSuratJalan(doc, data, logos) {
  let y = drawTableHead(doc, drawHeader(doc, data, logos));
  for (const row of data.rows) {
    if (y + ROW_H > BOTTOM) {
      doc.addPage();
      y = drawTableHead(doc, M + 5);
    }
    y = drawRow(doc, row, y);
  }

  if (y + SIGN_H > BOTTOM) {
    doc.addPage();
    y = M + 5;
  }
  drawSignatures(doc, data, drawTotal(doc, data, y) + 4);
  drawFooters(doc, data.no);
  return doc;
}
